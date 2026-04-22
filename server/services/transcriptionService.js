require('dotenv').config();

const { OpenAI } = require("openai");
const { toFile } = require("openai/uploads");

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.warn("OPENAI_API_KEY not found in .env. Transcription will fail.");
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function transcribeAudioWhisper({ audioBuffer, filename = "audio.m4a" }) {
  if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is missing.");
  if (!audioBuffer || audioBuffer.length === 0) throw new Error("Audio buffer is required for transcription.");

  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
  const file = await toFile(audioBuffer, filename);

  // Retry 3 attempts with simple backoff
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await openai.audio.transcriptions.create({
        file,
        model: "whisper-1",
      });
      return (result?.text || "").trim();
    } catch (e) {
      lastErr = e;
      const status = e?.status || e?.response?.status;
      const retryable = !status || (status >= 500 && status < 600) || status === 429;
      if (attempt === 3 || !retryable) break;
      await delay(500 * attempt);
    }
  }

  const msg = lastErr?.message || "Unknown Whisper error";
  throw new Error(`Whisper transcription failed after 3 attempts: ${msg}`);
}

module.exports = { transcribeAudio: transcribeAudioWhisper };