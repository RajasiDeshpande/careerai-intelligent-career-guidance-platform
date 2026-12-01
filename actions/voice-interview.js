"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { checkUser } from "@/lib/checkUser";

async function requireDbUser() {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) throw new Error("Unauthorized");

  let user = await db.user.findUnique({
    where: { clerkUserId },
    select: {
      id: true,
      industry: true,
      skills: true,
      experience: true,
      resume: { select: { id: true } },
    },
  });

  if (!user) {
    const created = await checkUser();
    if (!created) throw new Error("User not found");
    user = {
      id: created.id,
      industry: created.industry,
      skills: created.skills,
      experience: created.experience,
      resume: null,
    };
  }
  return user;
}

export async function getVoiceInterviewContext() {
  const user = await requireDbUser();
  return {
    industry: user.industry || "",
    skills: user.skills || [],
    experience: user.experience,
    hasResume: Boolean(user.resume?.id),
  };
}

export async function getVoiceInterviews() {
  const user = await requireDbUser();
  return await db.voiceInterviewSession.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      role: true,
      experienceLevel: true,
      difficulty: true,
      interviewType: true,
      status: true,
      overallScore: true,
      technicalScore: true,
      communicationScore: true,
      durationSeconds: true,
      createdAt: true,
      completedAt: true,
    },
  });
}

export async function getVoiceInterviewById(id) {
  const user = await requireDbUser();
  if (typeof id !== "string" || !id.trim()) return null;

  const session = await db.voiceInterviewSession.findUnique({
    where: { id: id.trim() },
  });

  if (!session || session.userId !== user.id) {
    return null;
  }
  return session;
}

