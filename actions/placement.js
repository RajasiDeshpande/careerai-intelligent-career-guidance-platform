"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { checkUser } from "@/lib/checkUser";
import { generateAIText } from "@/lib/ai-provider";
import { executeCodeInSandbox, getAvailableCodingLanguages } from "@/lib/placement/sandbox";

const CATEGORIES = ["Aptitude", "Technical", "Verbal"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const generateConfigSchema = z.object({
  category: z.enum(CATEGORIES),
  topics: z.array(z.string().trim().min(1)).min(1).max(8),
  difficulty: z.enum(DIFFICULTIES),
  questionCount: z.coerce.number().int().min(5).max(15).default(10),
  timed: z.boolean().default(false),
  timeLimitMinutes: z.coerce.number().int().min(3).max(45).default(15),
  customTopic: z.string().trim().max(100).optional(),
});

const questionItemSchema = z
  .object({
    question: z.string().trim().min(1),
    topic: z.string().trim().min(1),
    passage: z.string().trim().optional(),
    options: z.array(z.string().trim().min(1)).length(4),
    correctAnswer: z.string().trim().min(1),
    explanation: z.string().trim().min(1),
  })
  .refine(({ options, correctAnswer }) => new Set(options).size === 4 && options.includes(correctAnswer));

const codingProblemSchema = z.object({
  title: z.string().trim().min(2),
  description: z.string().trim().min(10),
  inputSpec: z.string().trim().min(2),
  outputSpec: z.string().trim().min(2),
  constraints: z.array(z.string().trim().min(1)).min(1),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional(),
      })
    )
    .min(1),
  testCases: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
      })
    )
    .min(3),
  starterCode: z.object({
    javascript: z.string(),
    python: z.string(),
    cpp: z.string(),
    java: z.string(),
  }),
});

async function requireUser() {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) throw new Error("Unauthorized");

  let user = await db.user.findUnique({
    where: { clerkUserId },
    select: { id: true, industry: true, skills: true, experience: true },
  });
  if (!user) {
    const created = await checkUser();
    if (!created) throw new Error("User not found");
    user = {
      id: created.id,
      industry: created.industry,
      skills: created.skills,
      experience: created.experience,
    };
  }
  return user;
}

function buildCategoryPrompt(user, cfg) {
  const topicList = [...cfg.topics, ...(cfg.customTopic ? [cfg.customTopic] : [])].join(", ");

  if (cfg.category === "Aptitude") {
    return `Generate ${cfg.questionCount} ${cfg.difficulty}-difficulty placement aptitude multiple-choice questions covering: ${topicList}.
Include exact numerical/logical verification so the correctAnswer is unambiguously one of the 4 distinct options, and provide a clear step-by-step explanation.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "string",
      "topic": "string (one of the requested topics)",
      "options": ["opt1", "opt2", "opt3", "opt4"],
      "correctAnswer": "exact match to one option",
      "explanation": "step-by-step solution"
    }
  ]
}`;
  }

  if (cfg.category === "Verbal") {
    return `Generate ${cfg.questionCount} ${cfg.difficulty}-difficulty English & Verbal Ability multiple-choice questions covering: ${topicList}.
For Reading Comprehension questions, include a concise "passage" field on the question object.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "string",
      "topic": "string (one of the requested topics)",
      "passage": "optional short reading passage if applicable",
      "options": ["opt1", "opt2", "opt3", "opt4"],
      "correctAnswer": "exact match to one option",
      "explanation": "clear grammar/reasoning explanation"
    }
  ]
}`;
  }

  return `Generate ${cfg.questionCount} ${cfg.difficulty}-difficulty Technical Interview multiple-choice questions for a ${
    user.industry || "software"
  } candidate (${user.experience != null ? `${user.experience} yrs exp` : "entry/mid"}${
    user.skills?.length ? `, skills: ${user.skills.join(", ")}` : ""
  }) covering: ${topicList}.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "string",
      "topic": "string (one of the requested topics)",
      "options": ["opt1", "opt2", "opt3", "opt4"],
      "correctAnswer": "exact match to one option",
      "explanation": "concise technical explanation"
    }
  ]
}`;
}

export async function generatePlacementQuiz(input) {
  const user = await requireUser();
  const cfg = generateConfigSchema.parse(input);

  const schema = z.object({
    questions: z.array(questionItemSchema).length(cfg.questionCount),
  });

  const prompt = buildCategoryPrompt(user, cfg);
  const generated = await generateAIText(`placement-${cfg.category.toLowerCase()}`, prompt, schema);

  const storedQuestions = generated.questions.map((q) => ({
    id: randomUUID(),
    question: q.question,
    topic: q.topic,
    ...(q.passage ? { passage: q.passage } : {}),
    options: q.options,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
  }));

  const pendingCategory = `${cfg.category}:Pending`;
  const attempt = await db.assessment.create({
    data: {
      userId: user.id,
      quizScore: 0,
      questions: storedQuestions,
      category: pendingCategory,
      topic: cfg.topics.join(", "),
      difficulty: cfg.difficulty,
      timeLimitSeconds: cfg.timed ? cfg.timeLimitMinutes * 60 : null,
    },
    select: { id: true, category: true, difficulty: true, timeLimitSeconds: true },
  });

  return {
    attemptId: attempt.id,
    category: cfg.category,
    difficulty: cfg.difficulty,
    timeLimitSeconds: attempt.timeLimitSeconds,
    questions: storedQuestions.map(({ id, question, topic, passage, options }) => ({
      id,
      question,
      topic,
      passage,
      options,
    })),
  };
}

export async function submitPlacementQuiz({ attemptId, answers, timeSpentSeconds }) {
  const user = await requireUser();
  const attempt = await db.assessment.findUnique({
    where: { id: attemptId },
  });
  if (!attempt || attempt.userId !== user.id) {
    throw new Error("Assessment attempt not found");
  }

  const baseCategory = attempt.category.replace(/:Pending$/, "");
  if (!attempt.category.endsWith(":Pending")) {
    return attempt;
  }

  const selections = new Map(answers.map((a) => [a.questionId, a.selectedOption]));
  const topicStats = {};
  let correctCount = 0;

  const gradedQuestions = attempt.questions.map((q) => {
    const userAnswer = selections.get(q.id) || "";
    const isCorrect = Boolean(userAnswer) && userAnswer === q.correctAnswer;
    if (isCorrect) correctCount += 1;

    const topicKey = q.topic || baseCategory;
    if (!topicStats[topicKey]) topicStats[topicKey] = { correct: 0, total: 0 };
    topicStats[topicKey].total += 1;
    if (isCorrect) topicStats[topicKey].correct += 1;

    return {
      question: q.question,
      topic: topicKey,
      ...(q.passage ? { passage: q.passage } : {}),
      answer: q.correctAnswer,
      userAnswer: userAnswer || "Unanswered",
      isCorrect,
      explanation: q.explanation,
    };
  });

  const score = Math.round((correctCount / gradedQuestions.length) * 1000) / 10;
  const weakTopics = Object.entries(topicStats)
    .filter(([, s]) => s.correct / s.total < 0.7)
    .map(([t]) => t);

  let improvementTip = null;
  if (weakTopics.length > 0) {
    try {
      improvementTip = await generateAIText(
        `placement-tip-${baseCategory.toLowerCase()}`,
        `A candidate scored ${score}% on a ${baseCategory} (${attempt.difficulty || "Medium"}) test and struggled with: ${weakTopics.join(
          ", "
        )}. Give a concise 2-sentence actionable study recommendation.`
      );
    } catch {
      improvementTip = `Focus your next practice session on ${weakTopics.join(", ")} to raise your ${baseCategory} accuracy.`;
    }
  }

  const updated = await db.assessment.update({
    where: { id: attempt.id },
    data: {
      category: baseCategory,
      quizScore: score,
      questions: gradedQuestions,
      topicBreakdown: topicStats,
      timeSpentSeconds: typeof timeSpentSeconds === "number" ? Math.max(0, Math.round(timeSpentSeconds)) : null,
      improvementTip,
    },
  });

  revalidatePath("/interview");
  return updated;
}

function summarizeCategory(records, scoreField = "quizScore") {
  if (!records.length) {
    return {
      total: 0,
      averageScore: null,
      latestScore: null,
      bestScore: null,
      trend: [],
      strengths: [],
      weakAreas: [],
    };
  }
  const scores = records.map((r) => r[scoreField]).filter((s) => typeof s === "number");
  const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
  const latest = scores.length ? scores[scores.length - 1] : null;
  const best = scores.length ? Math.max(...scores) : null;

  const topicAgg = {};
  for (const r of records) {
    if (r.topicBreakdown && typeof r.topicBreakdown === "object") {
      for (const [topic, stat] of Object.entries(r.topicBreakdown)) {
        if (!topicAgg[topic]) topicAgg[topic] = { correct: 0, total: 0 };
        topicAgg[topic].correct += stat.correct || 0;
        topicAgg[topic].total += stat.total || 0;
      }
    }
  }

  const topicRates = Object.entries(topicAgg)
    .filter(([, s]) => s.total > 0)
    .map(([topic, s]) => ({ topic, rate: Math.round((s.correct / s.total) * 100) }));

  return {
    total: records.length,
    averageScore: avg,
    latestScore: latest,
    bestScore: best,
    trend: records.map((r) => ({
      date: r.createdAt,
      score: r[scoreField],
    })),
    strengths: topicRates.filter((t) => t.rate >= 75).map((t) => `${t.topic} (${t.rate}%)`),
    weakAreas: topicRates.filter((t) => t.rate < 70).map((t) => `${t.topic} (${t.rate}%)`),
  };
}

export async function getPlacementDashboardData() {
  const user = await requireUser();

  const [assessments, codingSubmissions, voiceSessions] = await Promise.all([
    db.assessment.findMany({
      where: {
        userId: user.id,
        category: { not: { endsWith: ":Pending" } },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.codingSubmission.findMany({
      where: { userId: user.id, status: { not: "PENDING" } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.voiceInterviewSession.findMany({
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
    }),
  ]);

  const byCat = {
    Aptitude: assessments.filter((a) => a.category === "Aptitude"),
    Technical: assessments.filter((a) => a.category === "Technical"),
    Verbal: assessments.filter((a) => a.category === "Verbal"),
  };

  return {
    categories: {
      Aptitude: {
        analytics: summarizeCategory(byCat.Aptitude, "quizScore"),
        records: [...byCat.Aptitude].reverse(),
      },
      Technical: {
        analytics: summarizeCategory(byCat.Technical, "quizScore"),
        records: [...byCat.Technical].reverse(),
      },
      Verbal: {
        analytics: summarizeCategory(byCat.Verbal, "quizScore"),
        records: [...byCat.Verbal].reverse(),
      },
      Coding: {
        analytics: summarizeCategory(codingSubmissions, "score"),
        records: [...codingSubmissions].reverse(),
      },
    },
    legacyTechnicalAssessments: byCat.Technical,
    voiceSessions,
    availableLanguages: getAvailableCodingLanguages(),
  };
}

export async function generateCodingProblem({ topic, difficulty }) {
  const user = await requireUser();
  const safeTopic = z.string().trim().min(2).max(80).parse(topic);
  const safeDiff = z.enum(DIFFICULTIES).parse(difficulty);

  const prompt = `Create an original ${safeDiff} coding problem on "${safeTopic}" suitable for standard stdin/stdout automated judging.
Requirements:
- Programs read from stdin and print exact output to stdout (no extra prompt text).
- Provide 1-2 examples and 4 deterministic testCases (stdin input + exact expectedOutput).
- Provide clean starterCode reading stdin in javascript (Node.js), python, cpp (C++17), and java.
Return ONLY valid JSON matching:
{
  "title": "string",
  "description": "string",
  "inputSpec": "string",
  "outputSpec": "string",
  "constraints": ["string"],
  "examples": [{ "input": "string", "output": "string", "explanation": "string" }],
  "testCases": [{ "input": "string", "expectedOutput": "string" }],
  "starterCode": {
    "javascript": "string",
    "python": "string",
    "cpp": "string",
    "java": "string"
  }
}`;

  const problem = await generateAIText("coding-problem", prompt, codingProblemSchema);

  const submission = await db.codingSubmission.create({
    data: {
      userId: user.id,
      title: problem.title,
      topic: safeTopic,
      difficulty: safeDiff,
      language: "javascript",
      problem,
      code: problem.starterCode.javascript,
      status: "PENDING",
      totalCount: problem.testCases.length,
    },
  });

  return {
    submissionId: submission.id,
    title: problem.title,
    topic: safeTopic,
    difficulty: safeDiff,
    problem: {
      description: problem.description,
      inputSpec: problem.inputSpec,
      outputSpec: problem.outputSpec,
      constraints: problem.constraints,
      examples: problem.examples,
      starterCode: problem.starterCode,
    },
  };
}

export async function runCodingSubmission({ submissionId, language, code, mode = "run" }) {
  const user = await requireUser();
  const sub = await db.codingSubmission.findUnique({ where: { id: submissionId } });
  if (!sub || sub.userId !== user.id) {
    throw new Error("Coding problem not found");
  }

  const allTests = sub.problem?.testCases || [];
  const targetTests = mode === "submit" ? allTests : allTests.slice(0, Math.min(2, allTests.length));

  const exec = await executeCodeInSandbox({
    language,
    code,
    testCases: targetTests,
  });

  if (mode === "run") {
    return exec;
  }

  const score = Math.round((exec.passedCount / Math.max(1, exec.totalCount)) * 1000) / 10;
  let explanation = null;
  try {
    explanation = await generateAIText(
      "coding-explanation",
      `Problem: ${sub.title} (${sub.topic}, ${sub.difficulty}).
Candidate submitted ${language} code and passed ${exec.passedCount}/${exec.totalCount} test cases (status: ${exec.status}).
Provide a concise 3-sentence explanation of the optimal approach, time/space complexity, and any fix needed.`
    );
  } catch {
    explanation = `Passed ${exec.passedCount}/${exec.totalCount} test cases (${exec.status}).`;
  }

  const updated = await db.codingSubmission.update({
    where: { id: sub.id },
    data: {
      language,
      code,
      status: exec.status,
      passedCount: exec.passedCount,
      totalCount: exec.totalCount,
      score,
      executionResults: exec.results,
      explanation,
    },
  });

  revalidatePath("/interview");
  return { ...exec, score, explanation, submissionId: updated.id };
}

