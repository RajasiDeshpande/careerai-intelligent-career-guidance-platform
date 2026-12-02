import net from "node:net";
import "./ws-env";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import WebSocket from "ws";

// Avoid Node 20+/24 Happy Eyeballs 250ms IPv6->IPv4 timeout stalls on Neon WebSockets.
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
  net.setDefaultAutoSelectFamilyAttemptTimeout(2000);
}

function createClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString || !new URL(connectionString).hostname.endsWith(".neon.tech")) {
    return new PrismaClient();
  }

  neonConfig.webSocketConstructor = WebSocket;
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 8000 });
  return new PrismaClient({ adapter: new PrismaNeon(pool) });
}

// Reuse the client and its pool across development hot reloads.
export const db = globalThis.careerPrisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.careerPrisma = db;
}
