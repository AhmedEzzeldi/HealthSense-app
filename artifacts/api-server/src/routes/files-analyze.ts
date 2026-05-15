import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const router: IRouter = Router();
const execFileP = promisify(execFile);

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const VISION_PROMPT =
  "You are a medical screening assistant analyzing an image uploaded by a " +
  "patient. Your job is to VISUALLY interpret what is in the image — you are " +
  "not an OCR tool. Describe the image in 3–6 specific sentences.\n\n" +
  "Identify the type of image first (photograph of body part / dermatological " +
  "photo / X-ray / MRI / CT scan / ultrasound / ECG strip / lab report / " +
  "prescription / pill or medication / other) and then describe the medically " +
  "relevant findings:\n" +
  "- Photographs of skin, wounds, eyes, mouth, or body parts: describe color, " +
  "  shape, distribution, swelling, discharge, asymmetry, lesion borders, " +
  "  apparent severity.\n" +
  "- X-rays / CT / MRI / ultrasound: describe the anatomical region " +
  "  (brain, chest, knee, abdomen, spine, etc.), the imaging plane " +
  "  (axial / sagittal / coronal), tissue contrast, and any visible " +
  "  abnormalities (mass, lesion, hyperintensity / hypointensity, fracture, " +
  "  effusion, opacity, asymmetry, atrophy, midline shift). For brain MRI " +
  "  mention sequence type if obvious (T1, T2, FLAIR, DWI). Even if no clear " +
  "  abnormality is present, describe what regions are shown and that they " +
  "  appear normal — never refuse to comment.\n" +
  "- ECG strips: describe rhythm, rate range, ST changes, obvious arrhythmia.\n" +
  "- Lab reports / prescriptions: list the most important values or drug " +
  "  names with their numeric values and units when visible.\n\n" +
  "If the image contains text in any language (Arabic, Chinese, Hindi, " +
  "Spanish, French, etc.), translate the medically relevant text into English " +
  "and include the original term in parentheses when useful. The ABSENCE of " +
  "text is not a problem — interpret the image visually. Never reply with " +
  "only \"no text detected\" or \"cannot read text\" for an imaging study or " +
  "photograph; always describe what you see.\n\n" +
  "If the image does not appear medically relevant, say so plainly. Never " +
  "give a definitive diagnosis — describe findings and suggest what they " +
  "might indicate, and recommend confirmation by a qualified clinician. " +
  "Write the entire response in English regardless of the image's source " +
  "language.";

const PDF_PAGE_VISION_PROMPT =
  "You are a medical screening assistant. The image you are seeing is a " +
  "rasterized page of a PDF document a patient uploaded. Read and describe " +
  "everything you can see on the page. Identify the document type first " +
  "(lab report / radiology report / discharge summary / prescription / " +
  "doctor's note / referral / imaging study / medical certificate / " +
  "insurance form / other). Then summarize the key medical content: " +
  "patient demographics if shown, test names with values and units, " +
  "diagnoses, medications with doses, dates, and any imaging findings or " +
  "physician impressions. If the page contains imaging (X-ray, MRI, CT, " +
  "ultrasound) describe the visible anatomical region and any abnormalities. " +
  "If text is in a non-English language (Arabic, Chinese, Hindi, Spanish, " +
  "French, etc.), translate the medically relevant content into English and " +
  "preserve numeric values exactly. Never reply with only \"can't read\" or " +
  "\"unclear\" — always describe what you see, even if partial. Write the " +
  "response in English. Be concise (4–8 sentences). Never give a definitive " +
  "diagnosis; describe findings and suggest what they might indicate.";

interface AnalyzeBody {
  filename?: string;
  mimeType?: string;
  dataUrl?: string;
}

function decodeBase64(dataUrl: string): Buffer | null {
  const m = /^data:[^;]+;base64,(.*)$/.exec(dataUrl);
  if (!m) return null;
  try {
    return Buffer.from(m[1], "base64");
  } catch {
    return null;
  }
}

function summarizeText(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "(no extractable text)";
  return cleaned.length > 1200 ? cleaned.slice(0, 1200) + "…" : cleaned;
}

const ALLOWED_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "text/plain",
]);
const MAX_FILE_BYTES = 6_000_000; // 6MB hard cap
const MIN_TEXT_FOR_SKIP_VISION = 200; // chars of extracted PDF text below which we also rasterize
const PDF_RASTER_PAGES = 3; // rasterize at most N pages
const PDF_RASTER_DPI = 150;

async function analyzeImageDataUrl(
  dataUrl: string,
  prompt: string,
  log: { error: (...args: unknown[]) => void },
): Promise<string> {
  try {
    const resp = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 700,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    });
    return (resp.choices[0]?.message?.content ?? "").trim();
  } catch (err) {
    log.error({ err }, "vision analysis failed");
    return "";
  }
}

/**
 * Rasterize first N pages of a PDF to PNG using poppler's pdftoppm.
 * Returns an array of PNG buffers (one per page). Empty array on failure.
 */
async function rasterizePdf(
  pdfBuf: Buffer,
  maxPages: number,
  dpi: number,
): Promise<Buffer[]> {
  const dir = await mkdtemp(join(tmpdir(), "pdfraster-"));
  try {
    const inPath = join(dir, "in.pdf");
    const outPrefix = join(dir, "page");
    await writeFile(inPath, pdfBuf);
    await execFileP(
      "pdftoppm",
      [
        "-png",
        "-r",
        String(dpi),
        "-f",
        "1",
        "-l",
        String(maxPages),
        inPath,
        outPrefix,
      ],
      { timeout: 30_000 },
    );
    const entries = (await readdir(dir))
      .filter((f) => f.startsWith("page") && f.endsWith(".png"))
      .sort();
    const pages: Buffer[] = [];
    for (const f of entries) {
      pages.push(await readFile(join(dir, f)));
    }
    return pages;
  } catch {
    return [];
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

router.post("/analyze", async (req, res) => {
  const { filename, mimeType, dataUrl } = (req.body || {}) as AnalyzeBody;
  if (!dataUrl || !mimeType || !filename) {
    return res.status(400).json({ error: "filename, mimeType and dataUrl are required" });
  }
  if (!ALLOWED_MIMES.has(mimeType)) {
    return res.status(415).json({ error: `Unsupported file type: ${mimeType}` });
  }
  if (typeof filename !== "string" || filename.length > 200) {
    return res.status(400).json({ error: "Invalid filename" });
  }
  const buf = decodeBase64(dataUrl);
  if (!buf) {
    return res.status(400).json({ error: "Invalid base64 dataUrl" });
  }
  if (buf.length > MAX_FILE_BYTES) {
    return res.status(413).json({ error: "File too large (max 6 MB)" });
  }
  const sizeKb = Math.round(buf.length / 1024);

  try {
    if (mimeType === "application/pdf" || /\.pdf$/i.test(filename)) {
      const mod: any = await import("pdf-parse/lib/pdf-parse.js");
      const pdfParse = mod.default ?? mod;

      let extractedText = "";
      let pages = 0;
      try {
        const parsed = await pdfParse(buf);
        extractedText = (parsed.text || "").trim();
        pages = parsed.numpages ?? parsed.numPages ?? 0;
      } catch (err) {
        req.log.error({ err }, "pdf-parse failed; will rely on vision");
      }

      // If text extraction returned little or nothing, the PDF is likely
      // scanned / image-based (e.g. exported MRI report, photographed Rx).
      // Rasterize pages and run them through vision so the assistant can
      // actually describe what's in the document.
      const needsVision = extractedText.length < MIN_TEXT_FOR_SKIP_VISION;
      const visionDescriptions: string[] = [];
      if (needsVision) {
        const pageImages = await rasterizePdf(
          buf,
          PDF_RASTER_PAGES,
          PDF_RASTER_DPI,
        );
        req.log.info(
          { filename, sizeKb, extractedChars: extractedText.length, rasterPages: pageImages.length },
          "pdf needs vision fallback",
        );
        for (let i = 0; i < pageImages.length; i++) {
          const png = pageImages[i];
          if (png.length > MAX_FILE_BYTES) continue;
          const url = `data:image/png;base64,${png.toString("base64")}`;
          const desc = await analyzeImageDataUrl(url, PDF_PAGE_VISION_PROMPT, req.log);
          if (desc) visionDescriptions.push(`Page ${i + 1}: ${desc}`);
        }
      }

      const textPart = extractedText ? summarizeText(extractedText) : "(no extractable text)";
      const visionPart = visionDescriptions.length
        ? visionDescriptions.join("\n\n")
        : "";

      let summary = `PDF "${filename}" — ${pages || "?"} page${pages === 1 ? "" : "s"}, ${sizeKb} KB.`;
      if (extractedText) summary += ` Extracted text: ${textPart}`;
      if (visionPart) summary += ` Visual analysis of pages: ${visionPart}`;
      if (!extractedText && !visionPart) {
        summary += " The document could not be read as text and visual analysis was unavailable. Ask the patient to re-upload a clearer copy.";
      }

      return res.json({
        kind: "pdf",
        filename,
        sizeKb,
        pages,
        textPreview: textPart,
        visionPreview: visionPart || undefined,
        summary,
      });
    }

    if (mimeType.startsWith("image/")) {
      const visionText = await analyzeImageDataUrl(dataUrl, VISION_PROMPT, req.log);
      const fallback = `Image "${filename}" (${sizeKb} KB, ${mimeType}). The patient attached this image alongside their symptoms.`;
      const description = visionText || fallback;
      return res.json({
        kind: "image",
        filename,
        sizeKb,
        textPreview: description,
        summary: `Image "${filename}" — visual analysis: ${description}`,
      });
    }

    // Plain text / unknown — best effort decode as UTF-8
    const text = summarizeText(buf.toString("utf8"));
    return res.json({
      kind: "text",
      filename,
      sizeKb,
      textPreview: text,
      summary: `File "${filename}" (${sizeKb} KB). Content: ${text}`,
    });
  } catch (err) {
    req.log.error({ err }, "File analyze failed");
    return res.status(500).json({
      error: "Could not analyze file",
      detail: (err as Error).message,
    });
  }
});

export default router;
