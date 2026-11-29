"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { generateInitialIndustryInsights, nextIndustryUpdate } from "@/lib/industry-insights";
import { onboardingSchema } from "@/app/lib/schema";
import { formatIndustryId } from "@/app/lib/industry-profile";
import { industries } from "@/data/industries";

export async function updateUser(input) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const profile = onboardingSchema.safeParse(input);
  if (!profile.success) throw new Error("Check your profile details and try again");

  const data = profile.data;
  const industry = industries.find((entry) => entry.id === data.industry);
  if (!industry?.subIndustries.includes(data.subIndustry)) {
    throw new Error("Select a valid industry and specialization");
  }
  const industryId = formatIndustryId(industry.id, data.subIndustry);

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  try {
    const existingInsight = await db.industryInsight.findUnique({
      where: { industry: industryId },
    });
    const insights = existingInsight ? null : await generateInitialIndustryInsights(industryId);

    const result = await db.$transaction(async (tx) => {
      const industryInsight = existingInsight ?? await tx.industryInsight.upsert({
        where: { industry: industryId },
        update: {},
        create: {
          ...insights,
          industry: industryId,
          nextUpdate: nextIndustryUpdate(),
        },
      });

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          industry: industryId,
          experience: data.experience,
          bio: data.bio,
          skills: data.skills ?? [],
        },
      });

      return { updatedUser, industryInsight };
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/profile");
    return { success: true, ...result };
  } catch (error) {
    console.error("Error updating user and industry:", error.message);
    throw new Error("Failed to update profile");
  }
}

export async function getCareerProfile() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { industry: true, experience: true, skills: true, bio: true },
  });

  if (!user) throw new Error("User not found");
  return user;
}

export async function getUserOnboardingStatus() {
  const profile = await getCareerProfile();
  return { isOnboarded: Boolean(profile.industry) };
}
