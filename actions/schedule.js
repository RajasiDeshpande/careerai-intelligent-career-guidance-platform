"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { checkUser } from "@/lib/checkUser";
import { inngest } from "@/lib/inngest/client";
import { DIFFICULTIES, EXPERIENCE_LEVELS, INTERVIEW_TYPES } from "@/lib/voice-interview/schemas.mjs";

const scheduleSchema = z.object({
  role: z.string().trim().min(2, "Target job role is required").max(120),
  interviewType: z.enum(INTERVIEW_TYPES),
  experienceLevel: z.enum(EXPERIENCE_LEVELS),
  difficulty: z.enum(DIFFICULTIES),
  scheduledForIso: z.string().datetime(),
  timeZone: z.string().trim().min(1).max(80),
  durationMinutes: z.coerce.number().int().min(5).max(45).default(15),
  questionLimit: z.coerce.number().int().min(3).max(15).default(5),
  topics: z.array(z.string().trim().min(1)).max(10).default([]),
  useResume: z.boolean().default(false),
  reminderMinutesBefore: z.coerce.number().int().min(5).max(120).default(15),
});

async function requireUser() {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) throw new Error("Unauthorized");
  let user = await db.user.findUnique({ where: { clerkUserId }, select: { id: true } });
  if (!user) {
    const created = await checkUser();
    if (!created) throw new Error("User not found");
    user = { id: created.id };
  }
  return user;
}

async function emitScheduledEvent(record) {
  try {
    await inngest.send({
      name: "interview/scheduled",
      data: {
        scheduleId: record.id,
        scheduledFor: record.scheduledFor.toISOString(),
        reminderMinutesBefore: record.reminderMinutesBefore,
      },
    });
  } catch {
    // Inngest dev/cloud may be offline locally; DB record remains authoritative.
  }
}

export async function scheduleInterview(input) {
  const user = await requireUser();
  const data = scheduleSchema.parse(input);
  const scheduledDate = new Date(data.scheduledForIso);

  if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
    throw new Error("Scheduled date and time must be in the future");
  }

  const record = await db.scheduledInterview.create({
    data: {
      userId: user.id,
      role: data.role,
      interviewType: data.interviewType,
      experienceLevel: data.experienceLevel,
      difficulty: data.difficulty,
      scheduledFor: scheduledDate,
      timeZone: data.timeZone,
      durationMinutes: data.durationMinutes,
      questionLimit: data.questionLimit,
      topics: data.topics,
      useResume: data.useResume,
      reminderMinutesBefore: data.reminderMinutesBefore,
      status: "SCHEDULED",
    },
  });

  await emitScheduledEvent(record);
  revalidatePath("/interview/voice");
  return record;
}

export async function getScheduledInterviews() {
  const user = await requireUser();

  // Transition expired SCHEDULED interviews past their grace window to MISSED
  const rows = await db.scheduledInterview.findMany({
    where: { userId: user.id },
    orderBy: { scheduledFor: "asc" },
  });

  const now = Date.now();
  const missedIds = rows
    .filter((r) => r.status === "SCHEDULED" && now > new Date(r.scheduledFor).getTime() + r.durationMinutes * 60_000)
    .map((r) => r.id);

  if (missedIds.length > 0) {
    await db.scheduledInterview.updateMany({
      where: { id: { in: missedIds }, userId: user.id, status: "SCHEDULED" },
      data: { status: "MISSED" },
    });
  }

  const refreshed =
    missedIds.length > 0
      ? await db.scheduledInterview.findMany({
          where: { userId: user.id },
          orderBy: { scheduledFor: "asc" },
        })
      : rows;

  const upcoming = refreshed.filter((r) => r.status === "SCHEDULED" || r.status === "JOINED");
  const history = refreshed.filter((r) => r.status !== "SCHEDULED" && r.status !== "JOINED").reverse();

  const reminders = upcoming.filter((r) => {
    const startMs = new Date(r.scheduledFor).getTime();
    const windowStart = startMs - r.reminderMinutesBefore * 60_000;
    return r.status === "SCHEDULED" && (r.reminderSentAt != null || (now >= windowStart && now <= startMs + 5 * 60_000));
  });

  return { upcoming, history, reminders };
}

export async function rescheduleInterview({ id, scheduledForIso, timeZone }) {
  const user = await requireUser();
  const nextDate = new Date(scheduledForIso);
  if (Number.isNaN(nextDate.getTime()) || nextDate.getTime() <= Date.now()) {
    throw new Error("New date and time must be in the future");
  }

  const existing = await db.scheduledInterview.findUnique({ where: { id } });
  if (!existing || existing.userId !== user.id) {
    throw new Error("Scheduled interview not found");
  }

  const updated = await db.scheduledInterview.update({
    where: { id },
    data: {
      scheduledFor: nextDate,
      ...(timeZone ? { timeZone } : {}),
      status: "SCHEDULED",
      reminderSentAt: null,
    },
  });

  await emitScheduledEvent(updated);
  revalidatePath("/interview/voice");
  return updated;
}

export async function cancelScheduledInterview(id) {
  const user = await requireUser();
  const result = await db.scheduledInterview.updateMany({
    where: { id, userId: user.id },
    data: { status: "CANCELLED" },
  });
  if (result.count === 0) throw new Error("Scheduled interview not found");
  revalidatePath("/interview/voice");
  return { success: true };
}

export async function markScheduledInterviewJoined(id) {
  const user = await requireUser();
  const existing = await db.scheduledInterview.findUnique({ where: { id } });
  if (!existing || existing.userId !== user.id) {
    throw new Error("Scheduled interview not found");
  }
  await db.scheduledInterview.update({
    where: { id },
    data: { status: "JOINED" },
  });
  revalidatePath("/interview/voice");
  return existing;
}

