import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// Internal-only description that becomes hidden context for the chat
// assistant. Always written in English so downstream LLM prompts stay
// consistent — the assistant translates findings into the patient's language.
// Multilingual content in the image (Arabic prescription, Chinese lab values,
// Spanish discharge summary, etc.) MUST be transliterated/translated so the
// information is captured regardless of the source language.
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
      // Use pdf-parse v1's inner lib path; the package's index file runs a
      // test fixture on require, which fails when there is no test PDF on disk.
      const mod: any = await import("pdf-parse/lib/pdf-parse.js");
      const pdfParse = mod.default ?? mod;
      const parsed = await pdfParse(buf);
      const text = summarizeText(parsed.text || "");
      const pages = parsed.numpages ?? parsed.numPages ?? 0;
      return res.json({
        kind: "pdf",
        filename,
        sizeKb,
        pages,
        textPreview: text,
        summary: `PDF "${filename}" — ${pages} page${pages === 1 ? "" : "s"}, ${sizeKb} KB. Extracted text: ${text}`,
      });
    }

    if (mimeType.startsWith("image/")) {
      let visionText = "";
      try {
        const resp = await openai.chat.completions.create({
          model: "gpt-5.4",
          max_completion_tokens: 600,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: VISION_PROMPT },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
        });
        visionText = (resp.choices[0]?.message?.content ?? "").trim();
      } catch (err) {
        req.log.error({ err }, "vision analysis failed");
        visionText = "";
      }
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
