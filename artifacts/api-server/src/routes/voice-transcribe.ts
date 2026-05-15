import { Router, type IRouter, type Request, type Response } from "express";
import OpenAI from "openai";
import { toFile } from "openai/uploads";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// IMPORTANT: do NOT prime the model with a long list of medical terms — that
// biases it toward inserting symptoms the patient never said. Health apps
// require strict verbatim accuracy. Transcribe exactly what was spoken.
const MEDICAL_PROMPT =
  "Transcribe verbatim. Output only the words the speaker actually said — " +
  "do not paraphrase, do not summarize, do not add or infer any words, " +
  "symptoms, or context that were not spoken. If a word is unclear, write " +
  "your best guess of that single word; never invent additional content. " +
  "Preserve the speaker's own phrasing and language.";

function extFromMime(mime: string, fallback = "webm"): string {
  if (!mime) return fallback;
  if (mime.includes("webm")) return "webm";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("mp4") || mime.includes("aac") || mime.includes("m4a")) return "m4a";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("flac")) return "flac";
  return fallback;
}

router.post("/transcribe", async (req: Request, res: Response) => {
  try {
    const { dataUrl, mimeType, language } = (req.body ?? {}) as {
      dataUrl?: string;
      mimeType?: string;
      language?: string;
    };
    if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
      return res.status(400).json({ error: "dataUrl (base64) is required" });
    }
    const comma = dataUrl.indexOf(",");
    if (comma < 0) {
      return res.status(400).json({ error: "Invalid dataUrl" });
    }
    const header = dataUrl.slice(5, comma);
    const inferredMime = (mimeType || header.split(";")[0] || "audio/webm").trim();
    const buf = Buffer.from(dataUrl.slice(comma + 1), "base64");
    if (buf.length < 200) {
      return res.status(400).json({ error: "Audio is too short to transcribe" });
    }
    if (buf.length > 25 * 1024 * 1024) {
      return res.status(413).json({ error: "Audio file exceeds 25MB limit" });
    }

    const ext = extFromMime(inferredMime);
    const file = await toFile(buf, `recording.${ext}`, { type: inferredMime });

    const result = await openai.audio.transcriptions.create({
      file,
      model: "gpt-4o-mini-transcribe",
      response_format: "json",
      prompt: MEDICAL_PROMPT,
      ...(language ? { language } : {}),
      temperature: 0,
    });

    const text = (result.text ?? "").trim();
    if (!text) {
      return res.status(422).json({
        error: "Could not understand the recording — please try again in a quieter place.",
      });
    }

    return res.json({
      text,
      mimeType: inferredMime,
      sizeKb: Math.round(buf.length / 1024),
      model: "gpt-4o-mini-transcribe",
    });
  } catch (err: unknown) {
    // Log internal detail server-side; do not surface to client to avoid
    // leaking provider/internal diagnostics.
    req.log?.error?.({ err }, "voice transcription failed");
    return res.status(500).json({
      error: "Transcription failed — please try again.",
    });
  }
});

export default router;
