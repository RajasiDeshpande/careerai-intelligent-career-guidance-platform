import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const webPort = Number(process.env.PORT || 3000);
const voicePort = Number(process.env.VOICE_SERVER_PORT || 8001);

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once("error", () => resolve(false))
      .once("listening", () => tester.close(() => resolve(true)))
      .listen(port, "127.0.0.1");
  });
}

function buildChildEnv() {
  const existingNodeOpts = process.env.NODE_OPTIONS || "";
  const happyEyeballsFlag = "--network-family-autoselection-attempt-timeout=2000";
  const nodeOptions = existingNodeOpts.includes("network-family-autoselection-attempt-timeout")
    ? existingNodeOpts
    : `${existingNodeOpts} ${happyEyeballsFlag}`.trim();

  const childEnv = {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
    WS_NO_BUFFER_UTIL: "1",
    WS_NO_UTF_8_VALIDATE: "1",
  };

  const envPath = path.join(process.cwd(), ".env");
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
      // Prefer non-empty project .env values over stale shell variables.
      if (val) {
        childEnv[key] = val;
      }
    }
  }

  return childEnv;
}

async function main() {
  const [webFree, voiceFree] = await Promise.all([isPortFree(webPort), isPortFree(voicePort)]);
  if (!webFree) {
    console.warn(`[dev] Port ${webPort} is already in use; Next.js may select an alternate port.`);
  }
  if (!voiceFree) {
    console.error(`[dev] Voice server port ${voicePort} is already in use. Stop the existing process or change VOICE_SERVER_PORT.`);
    process.exit(1);
  }

  const env = buildChildEnv();
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const voiceScript = path.join(process.cwd(), "voice-server", "server.mjs");

  const web = spawn(process.execPath, [nextBin, "dev", "-p", String(webPort)], {
    stdio: "inherit",
    env,
  });
  const voice = spawn(process.execPath, [voiceScript], {
    stdio: "inherit",
    env,
  });

  let shuttingDown = false;
  function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      web.kill();
    } catch {}
    try {
      voice.kill();
    } catch {}
    process.exit(code);
  }

  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));

  web.on("exit", (code) => {
    if (!shuttingDown) shutdown(code ?? 0);
  });
  voice.on("exit", (code) => {
    if (!shuttingDown) shutdown(code ?? 0);
  });
}

main();
