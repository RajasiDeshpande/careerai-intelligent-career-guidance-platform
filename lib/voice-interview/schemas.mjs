import { z } from "zod";

export const EXPERIENCE_LEVELS = ["Entry / Junior", "Mid-Level", "Senior", "Staff / Lead"];
export const DIFFICULTIES = ["Easy", "Medium", "Hard", "Adaptive"];
export const INTERVIEW_TYPES = ["Technical", "HR", "Behavioral", "Mixed"];

export const voiceConfigSchema = z.object({
  role: z.string().trim().min(2, "Target job role is required").max(120),
  experienceLevel: z.enum(EXPERIENCE_LEVELS),
  difficulty: z.enum(DIFFICULTIES),
  interviewType: z.enum(INTERVIEW_TYPES),
  questionLimit: z.coerce.number().int().min(2).max(15).default(5),
  durationMinutes: z.coerce.number().int().min(3).max(45).default(15),
  useResume: z.boolean().default(false),
});

export const wsClientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ping"), ts: z.number().optional() }),
  z.object({ type: z.literal("pause") }),
  z.object({ type: z.literal("resume") }),
  z.object({ type: z.literal("end_interview") }),
  z.object({ type: z.literal("barge_in"), turnId: z.string().optional() }),
  z.object({ type: z.literal("playback_ended"), responseId: z.string().optional() }),
  z.object({ type: z.literal("speech_ended_client"), turnId: z.string().optional() }),
  z.object({ type: z.literal("visual_context"), summary: z.string().trim().min(1).max(600) }),
]);

export const questionEvaluationSchema = z.object({
  question: z.string().min(1),
  candidateAnswerSummary: z.string().min(1),
  technicalAccuracy: z.number().min(0).max(100).nullable(),
  communicationClarity: z.number().min(0).max(100).nullable(),
  relevance: z.enum(["Relevant", "Partially Relevant", "Off-Topic", "Uncertain"]),
  verdict: z.enum(["Strong", "Acceptable", "Incomplete", "Incorrect", "Uncertain"]),
  feedback: z.string().min(1),
  suggestedImprovedAnswer: z.string().optional(),
});

export const evaluationReportSchema = z.object({
  assessmentStatus: z.enum(["complete", "incomplete"]),
  insufficientEvidenceReason: z.string().optional(),
  overallScore: z.number().min(0).max(100).nullable(),
  technicalPerformance: z.object({
    score: z.number().min(0).max(100).nullable(),
    summary: z.string().min(1),
  }),
  communicationPerformance: z.object({
    score: z.number().min(0).max(100).nullable(),
    summary: z.string().min(1),
  }),
  questionEvaluations: z.array(questionEvaluationSchema),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  incorrectOrIncompleteAnswers: z.array(z.string()),
  suggestedImprovedAnswers: z.array(z.string()),
  recommendedPreparationTopics: z.array(z.string()),
  improvementSuggestions: z.array(z.string()),
});

/**
 * Strip personal contact details (emails, phone numbers, social URLs) from resume
 * markdown before passing relevant experience/skills to external AI providers.
 */
export function sanitizeResumeText(content) {
  if (typeof content !== "string" || !content.trim()) return "";
  return content
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email redacted]")
    .replace(/(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, "[phone redacted]")
    .replace(/https?:\/\/(www\.)?(linkedin\.com|twitter\.com|x\.com|github\.com)\S*/gi, "[profile link redacted]")
    .slice(0, 4000);
}

