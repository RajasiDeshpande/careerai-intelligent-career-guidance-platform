import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { db } from "@/lib/prisma";

const visualSchema = z.object({
  sessionId: z.string().min(1),
  imageBase64: z.string().min(100).max(600_000),
});

export async function POST(req) {
  try {
    const { userId: clerkUserId } = await auth();
    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = visualSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid visual frame payload" }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { clerkUserId },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const session = await db.voiceInterviewSession.findUnique({
      where: { id: parsed.data.sessionId },
      select: { id: true, userId: true },
    });
    if (!session || session.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return NextResponse.json(
        { error: "Visual understanding provider is not configured." },
        { status: 503 }
      );
    }

    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({
      model: "gemini-3.1-flash-lite",
    });

    const prompt =
      "Describe ONLY any intentionally shown diagram, code, whiteboard, or document visible in this frame in 1-2 neutral sentences. Do NOT comment on or evaluate the person's face, appearance, emotion, or body language. If nothing technical/document-related is shown, say 'No diagram or document visible.'";

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: parsed.data.imageBase64, mimeType: "image/jpeg" } },
    ]);

    const summary = result.response.text()?.trim() || "No diagram or document visible.";
    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Visual context error:", error.message);
    return NextResponse.json({ error: "Visual understanding unavailable" }, { status: 503 });
  }
}

