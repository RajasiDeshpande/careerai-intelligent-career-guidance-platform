import { NonRetriableError } from "inngest";
import { db } from "@/lib/prisma";
import { generateAIInsights, nextIndustryUpdate } from "@/lib/industry-insights";
import { inngest } from "./client";

export const generateIndustryInsights = inngest.createFunction(
  { name: "Generate Industry Insights" },
  { cron: "0 0 * * 0" }, // Run every Sunday at midnight
  async ({ step }) => {
    const industries = await step.run("Fetch industries", () =>
      db.industryInsight.findMany({ select: { industry: true } })
    );

    const failures = [];
    for (const { industry } of industries) {
      try {
        const insights = await step.run("Generate " + industry + " insights", () =>
          generateAIInsights(industry)
        );
        await step.run("Update " + industry + " insights", async () => {
          const lastUpdated = new Date();
          await db.industryInsight.update({
            where: { industry },
            data: { ...insights, lastUpdated, nextUpdate: nextIndustryUpdate(lastUpdated) },
          });
        });
      } catch {
        // An exhausted step remains visible in the run alongside later successes.
        failures.push(industry);
      }
    }

    if (failures.length) {
      throw new NonRetriableError("Industry insight refresh failed for " + failures.join(", "));
    }
  }
);
