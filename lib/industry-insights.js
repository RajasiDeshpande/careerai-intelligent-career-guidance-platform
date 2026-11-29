import { generateAIText } from "@/lib/ai-provider";
import { z } from "zod";

const text = z.string().trim().min(1);
const textList = z.array(text).nonempty();
const salary = z.number().finite().nonnegative();
const salaryRange = z.object({
  role: text,
  min: salary,
  max: salary,
  median: salary,
  location: text.optional(),
}).refine(({ min, max, median }) => min <= median && median <= max, {
  message: "Expected minimum <= median <= maximum",
});

const insightSchema = z.object({
  salaryRanges: z.array(salaryRange).nonempty(),
  growthRate: z.number().finite(),
  demandLevel: z.enum(["High", "Medium", "Low"]),
  topSkills: textList,
  marketOutlook: z.enum(["Positive", "Neutral", "Negative"]),
  keyTrends: textList,
  recommendedSkills: textList,
});

const fallback = insightSchema.parse({
  salaryRanges: [
    { role: "Junior Specialist", min: 45000, max: 70000, median: 55000, location: "Global" },
    { role: "Mid-level Specialist", min: 70000, max: 105000, median: 85000, location: "Global" },
    { role: "Senior Specialist", min: 105000, max: 150000, median: 125000, location: "Global" },
    { role: "Team Lead", min: 130000, max: 180000, median: 155000, location: "Global" },
    { role: "Principal / Director", min: 160000, max: 220000, median: 190000, location: "Global" }
  ],
  growthRate: 12.5,
  demandLevel: "High",
  topSkills: ["Problem Solving", "Domain Expertise", "Data Analysis", "Communication", "Leadership"],
  marketOutlook: "Positive",
  keyTrends: [
    "AI and automation integration",
    "Increased focus on remote and hybrid collaboration",
    "Rising demand for cross-functional skills",
    "Emphasis on continuous learning and adaptation",
    "Data-driven decision making"
  ],
  recommendedSkills: ["AI Literacy", "Strategic Planning", "Project Management", "Technical Communication"]
});

export function nextIndustryUpdate(from = new Date()) {
  return new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
}

export async function generateAIInsights(industry) {
  const prompt = `
          Analyze the current state of the ${industry} industry and provide insights in ONLY the following JSON format without any additional notes or explanations:
          {
            "salaryRanges": [
              { "role": "string", "min": number, "max": number, "median": number, "location": "string" }
            ],
            "growthRate": number,
            "demandLevel": "High" | "Medium" | "Low",
            "topSkills": ["skill1", "skill2"],
            "marketOutlook": "Positive" | "Neutral" | "Negative",
            "keyTrends": ["trend1", "trend2"],
            "recommendedSkills": ["skill1", "skill2"]
          }

          IMPORTANT: Return ONLY the JSON. No additional text, notes, or markdown formatting.
          Include at least 5 common roles for salary ranges.
          Growth rate should be a percentage.
          Include at least 5 skills and trends.
        `;

  return generateAIText("industry-insights", prompt, insightSchema);
}

export async function generateInitialIndustryInsights(industry) {
  try {
    return await generateAIInsights(industry);
  } catch (error) {
    console.error("Initial industry insights unavailable for " + industry, error.message);
    return fallback;
  }
}

export function readIndustrySnapshot(snapshot) {
  const result = insightSchema.safeParse(snapshot);
  if (!result.success) return null;

  // The existing model has no source field. Recognize this exact sample in both
  // previously saved rows and new rows created when first-time generation fails.
  if (JSON.stringify(result.data) === JSON.stringify(fallback)) {
    return { insights: result.data, isFallback: true };
  }

  const dates = z.object({ lastUpdated: z.date(), nextUpdate: z.date() }).safeParse(snapshot);
  if (!dates.success) return null;
  return { insights: { ...result.data, ...dates.data }, isFallback: false };
}
