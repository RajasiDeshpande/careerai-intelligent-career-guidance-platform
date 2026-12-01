import fs from "node:fs";
import path from "node:path";

/**
 * Load .env from project root without exposing secrets, and detect stale shell overrides.
 */
export function loadVoiceEnv(rootDir = process.cwd()) {
  const envPath = path.join(rootDir, ".env");
  const fileVars = {};

  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      fileVars[key] = val;
    }

    for (const [key, val] of Object.entries(fileVars)) {
      if (process.env[key] !== undefined && process.env[key] !== val) {
        console.warn(`[VoiceServer] Shell env var ${key} overrides .env value`);
      } else if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }

  const config = {
    port: Number(process.env.VOICE_SERVER_PORT || 8001),
    deepgramApiKey: process.env.DEEPGRAM_API_KEY?.trim() || "",
    deepgramSttModel: process.env.DEEPGRAM_STT_MODEL?.trim() || "nova-3",
    deepgramTtsModel: process.env.DEEPGRAM_TTS_MODEL?.trim() || "aura-2-thalia-en",
    groqApiKey: process.env.GROQ_API_KEY?.trim() || "",
    groqModel: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b",
    databaseUrl: process.env.DATABASE_URL?.trim() || "",
    clerkSecretKey: process.env.CLERK_SECRET_KEY?.trim() || "",
    allowedOrigins: (
      process.env.VOICE_ALLOWED_ORIGINS ||
      "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001"
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    maxSessionsPerUser: Number(process.env.VOICE_MAX_SESSIONS_PER_USER || 2),
    maxSessionDurationMs: Number(process.env.VOICE_MAX_DURATION_MS || 45 * 60 * 1000),
    sessionRecoveryWindowMs: Number(process.env.VOICE_RECOVERY_WINDOW_MS || 2 * 60 * 1000),
  };

  const missing = [];
  if (!config.deepgramApiKey) missing.push("DEEPGRAM_API_KEY");
  if (!config.groqApiKey) missing.push("GROQ_API_KEY");
  if (!config.databaseUrl) missing.push("DATABASE_URL");
  if (!config.clerkSecretKey) missing.push("CLERK_SECRET_KEY");

  return { config, missing };
}

