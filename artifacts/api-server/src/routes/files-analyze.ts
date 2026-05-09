import { Router, type IRouter } from "express";

const router: IRouter = Router();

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

router.post("/analyze", async (req, res) => {
  const { filename, mimeType, dataUrl } = (req.body || {}) as AnalyzeBody;
  if (!dataUrl || !mimeType || !filename) {
    return res.status(400).json({ error: "filename, mimeType and dataUrl are required" });
  }
  const buf = decodeBase64(dataUrl);
  if (!buf) {
    return res.status(400).json({ error: "Invalid base64 dataUrl" });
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
      return res.json({
        kind: "image",
        filename,
        sizeKb,
        textPreview: "",
        summary: `Image attached: ${filename} (${sizeKb} KB, ${mimeType}). Please describe what it shows so the AI can use it as additional context.`,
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
