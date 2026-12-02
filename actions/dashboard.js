"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { checkUser } from "@/lib/checkUser";
import {
  generateInitialIndustryInsights,
  nextIndustryUpdate,
  readIndustrySnapshot,
} from "@/lib/industry-insights";

export async function getIndustryInsights() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  let user = await db.user.findUnique({
    where: { clerkUserId: userId },
    include: { industryInsight: true },
  });

  if (!user) {
    const created = await checkUser();
    if (!created) throw new Error("User not found");
    user = { ...created, industryInsight: null };
  }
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
