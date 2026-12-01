import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { checkUser } from "@/lib/checkUser";
import { voiceConfigSchema } from "@/lib/voice-interview/schemas.mjs";
import { signVoiceTicket } from "@/lib/voice-interview/ticket.mjs";

export async function POST(req) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let user = await db.user.findUnique({
      where: { clerkUserId },
      select: { id: true, industry: true, skills: true, experience: true, resume: { select: { id: true } } },
    });

    if (!user) {
      const created = await checkUser();
      if (!created) {
        return NextResponse.json({ error: "User record not found" }, { status: 404 });
      }
      user = {
        id: created.id,
        industry: created.industry,
        skills: created.skills,
        experience: created.experience,
        resume: null,
      };
    }

    const body = await req.json().catch(() => ({}));
    const wsUrl = process.env.NEXT_PUBLIC_VOICE_WS_URL?.trim() || "ws://localhost:8001";

    // Reconnection path: verify ownership of existing session
    if (typeof body.sessionId === "string" && body.sessionId.trim()) {
      const existing = await db.voiceInterviewSession.findUnique({
        where: { id: body.sessionId.trim() },
        select: { id: true, userId: true, status: true },
      });
      if (!existing || existing.userId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (existing.status === "COMPLETED") {
        return NextResponse.json({ error: "Session already completed" }, { status: 409 });
      }
      const ticket = signVoiceTicket({ sessionId: existing.id, userId: user.id }, 60);
      return NextResponse.json({ ticket, sessionId: existing.id, wsUrl });
    }

    const parsed = voiceConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid interview configuration" },
        { status: 400 }
      );
    }

    // Per-user hourly session limit
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await db.voiceInterviewSession.count({
      where: { userId: user.id, createdAt: { gte: oneHourAgo } },
    });
    if (recentCount >= 12) {
      return NextResponse.json(
        { error: "Hourly voice interview limit reached. Please try again later." },
        { status: 429 }
      );
    }

    const cfg = parsed.data;
    const session = await db.voiceInterviewSession.create({
      data: {
        userId: user.id,
        role: cfg.role,
        experienceLevel: cfg.experienceLevel,
        difficulty: cfg.difficulty,
        interviewType: cfg.interviewType,
        questionLimit: cfg.questionLimit,
        durationMinutes: cfg.durationMinutes,
        usedResume: Boolean(cfg.useResume && user.resume?.id),
        status: "INITIALIZING",
      },
      select: { id: true },
    });

    const ticket = signVoiceTicket({ sessionId: session.id, userId: user.id }, 60);
    return NextResponse.json({ ticket, sessionId: session.id, wsUrl });
  } catch (error) {
    console.error("Voice ticket error:", error.message);
    return NextResponse.json({ error: "Failed to initialize voice session" }, { status: 500 });
  }
}

