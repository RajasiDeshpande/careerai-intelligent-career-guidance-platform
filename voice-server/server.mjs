import http from "node:http";
import { WebSocketServer } from "ws";
import { loadVoiceEnv } from "./config.mjs";
import { createVoicePrismaClient } from "./prisma.mjs";
import { verifyVoiceTicket } from "../lib/voice-interview/ticket.mjs";
import { sanitizeResumeText, wsClientMessageSchema } from "../lib/voice-interview/schemas.mjs";
import { VoiceInterviewSessionManager } from "./session-manager.mjs";

const { config, missing } = loadVoiceEnv();

if (missing.length > 0) {
  console.warn(`[VoiceServer] Missing env configuration: ${missing.join(", ")}`);
}

const db = createVoicePrismaClient(config.databaseUrl);
const activeSessions = new Map();
const userSessionCounts = new Map();

function incrementUserSession(userId) {
  userSessionCounts.set(userId, (userSessionCounts.get(userId) || 0) + 1);
}

function decrementUserSession(userId) {
  const next = Math.max(0, (userSessionCounts.get(userId) || 1) - 1);
  if (next === 0) userSessionCounts.delete(userId);
  else userSessionCounts.set(userId, next);
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && config.allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Methods": "GET, OPTIONS" });
    res.end();
    return;
  }
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        activeSessions: activeSessions.size,
        providersConfigured: Boolean(config.deepgramApiKey && config.groqApiKey),
        missingConfig: missing,
      })
    );
    return;
  }
  res.writeHead(404);
  res.end("Not found");
});

const wss = new WebSocketServer({
  server,
  maxPayload: 64 * 1024,
});

// Heartbeat to detect and clean up dead client sockets.
const heartbeatInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25_000);

wss.on("close", () => clearInterval(heartbeatInterval));

wss.on("connection", async (ws, req) => {
  ws.isAlive = true;
  ws.on("pong", () => {
    ws.isAlive = true;
  });

  const origin = req.headers.origin;
  if (origin && !config.allowedOrigins.includes(origin)) {
    ws.close(1008, "Origin not allowed");
    return;
  }

  let ticket;
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const token = url.searchParams.get("ticket");
    ticket = verifyVoiceTicket(token);
  } catch {
    ws.close(1008, "Unauthorized");
    return;
  }

  try {
    const sessionRecord = await db.voiceInterviewSession.findUnique({
      where: { id: ticket.sessionId },
      include: {
        user: {
          select: {
            id: true,
            industry: true,
            skills: true,
            experience: true,
            bio: true,
            resume: { select: { content: true } },
          },
        },
      },
    });

    if (!sessionRecord || sessionRecord.userId !== ticket.userId) {
      ws.close(1008, "Forbidden");
      return;
    }

    if (sessionRecord.status === "COMPLETED") {
      ws.close(1008, "Session already completed");
      return;
    }

    let manager = activeSessions.get(sessionRecord.id);
    if (!manager) {
      const currentCount = userSessionCounts.get(ticket.userId) || 0;
      if (currentCount >= config.maxSessionsPerUser) {
        ws.close(1008, "Too many active voice sessions");
        return;
      }

      const resumeSummary =
        sessionRecord.usedResume && sessionRecord.user.resume?.content
          ? sanitizeResumeText(sessionRecord.user.resume.content)
          : "";

      incrementUserSession(ticket.userId);
      manager = new VoiceInterviewSessionManager({
        sessionRecord,
        profile: sessionRecord.user,
        resumeSummary,
        config,
        db,
        onCleanup: (sid) => {
          activeSessions.delete(sid);
          decrementUserSession(ticket.userId);
        },
      });
      activeSessions.set(sessionRecord.id, manager);
      manager.attachClient(ws);
      manager.initialize().catch((err) => {
        console.error("[VoiceServer] Session initialization error:", err.message);
      });
    } else {
      manager.attachClient(ws);
    }

    ws.on("message", (data, isBinary) => {
      if (isBinary) {
        manager.handleClientAudio(data);
        return;
      }
      try {
        const parsed = wsClientMessageSchema.parse(JSON.parse(data.toString("utf8")));
        manager.handleClientMessage(parsed);
      } catch {
        ws.send(JSON.stringify({ type: "error", recoverable: true, message: "Invalid message payload" }));
      }
    });

    ws.on("close", () => {
      manager.detachClient();
    });
  } catch (err) {
    console.error("[VoiceServer] Connection setup failed:", err.message);
    ws.close(1011, "Internal server error");
  }
});

server.listen(config.port, () => {
  console.info(`[VoiceServer] Listening on ws://localhost:${config.port} (STT=${config.deepgramSttModel}, TTS=${config.deepgramTtsModel}, LLM=${config.groqModel})`);
});

