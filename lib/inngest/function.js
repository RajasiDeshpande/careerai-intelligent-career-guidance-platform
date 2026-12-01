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

export const sendInterviewReminder = inngest.createFunction(
  { id: "send-interview-reminder", name: "Send Scheduled Interview Reminder" },
  { event: "interview/scheduled" },
  async ({ event, step }) => {
    const { scheduleId, scheduledFor, reminderMinutesBefore = 15 } = event.data || {};
    if (!scheduleId || !scheduledFor) return { skipped: true };

    const targetMs = new Date(scheduledFor).getTime() - reminderMinutesBefore * 60 * 1000;
    if (targetMs > Date.now()) {
      await step.sleepUntil("wait-until-reminder", new Date(targetMs));
    }

    const delivered = await step.run("deliver-in-app-reminder", async () => {
      const record = await db.scheduledInterview.findUnique({ where: { id: scheduleId } });
      if (!record || record.status !== "SCHEDULED" || record.reminderSentAt) {
        return { skipped: true };
      }
      // Verify schedule wasn't moved to a later time after this event was queued
      if (new Date(record.scheduledFor).toISOString() !== scheduledFor) {
        return { rescheduled: true };
      }
      const update = await db.scheduledInterview.updateMany({
        where: { id: scheduleId, status: "SCHEDULED", reminderSentAt: null },
        data: { reminderSentAt: new Date() },
      });
      return { delivered: update.count > 0 };
    });

    return delivered;
  }
);
