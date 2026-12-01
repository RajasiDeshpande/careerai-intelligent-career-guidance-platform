import crypto from "node:crypto";

function getSigningSecret() {
  const secret = process.env.VOICE_TICKET_SECRET?.trim() || process.env.CLERK_SECRET_KEY?.trim();
  if (!secret) {
    throw new Error("Missing signing secret (CLERK_SECRET_KEY or VOICE_TICKET_SECRET)");
  }
  return secret;
}

export function signVoiceTicket(payload, ttlSeconds = 60) {
  const secret = getSigningSecret();
  const data = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    nonce: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyVoiceTicket(token) {
  if (typeof token !== "string" || !token.includes(".")) {
    throw new Error("Invalid ticket format");
  }
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) throw new Error("Malformed ticket");

  const secret = getSigningSecret();
  const expected = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error("Invalid ticket signature");
  }

  const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  if (!parsed?.sessionId || !parsed?.userId || !parsed?.exp) {
    throw new Error("Incomplete ticket payload");
  }
  if (Math.floor(Date.now() / 1000) > parsed.exp) {
    throw new Error("Ticket expired");
  }
  return parsed;
}

