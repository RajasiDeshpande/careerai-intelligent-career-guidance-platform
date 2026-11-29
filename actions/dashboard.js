"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import {
  generateInitialIndustryInsights,
  nextIndustryUpdate,
  readIndustrySnapshot,
} from "@/lib/industry-insights";

export async function getIndustryInsights() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    include: { industryInsight: true },
  });

  if (!user) throw new Error("User not found");
  if (!user.industry) return null;

  let snapshot = user.industryInsight;
  if (!snapshot) {
    const insights = await generateInitialIndustryInsights(user.industry);
    snapshot = await db.industryInsight.upsert({
      where: { industry: user.industry },
      update: {},
      create: {
        ...insights,
        industry: user.industry,
        nextUpdate: nextIndustryUpdate(),
      },
    });
  }

  return { industry: user.industry, snapshot: readIndustrySnapshot(snapshot) };
}
