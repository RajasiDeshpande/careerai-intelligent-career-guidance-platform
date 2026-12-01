import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import WebSocket from "ws";

export function createVoicePrismaClient(connectionString = process.env.DATABASE_URL) {
  if (!connectionString || !new URL(connectionString).hostname.endsWith(".neon.tech")) {
    return new PrismaClient();
  }

  neonConfig.webSocketConstructor = WebSocket;
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 8000 });
  return new PrismaClient({ adapter: new PrismaNeon(pool) });
}

