"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/prisma";
import { checkUser } from "@/lib/checkUser";
import { auth } from "@clerk/nextjs/server";
import { generateAIText } from "@/lib/ai-provider";

// Reuse Assessment storage while keeping ungraded rows out of completed history.
const PENDING_CATEGORY = "Technical:Pending";
const COMPLETED_CATEGORY = "Technical";
const QUESTION_COUNT = 10;
const questionText = z.string().trim().min(1);
const quizSchema = z.object({
  questions: z.array(z.object({
    question: questionText,
    options: z.array(questionText).length(4),
    correctAnswer: questionText,
    explanation: questionText,
  }).refine(({ options, correctAnswer }) =>
    new Set(options).size === options.length && options.includes(correctAnswer)
  )).length(QUESTION_COUNT),
});

const attemptIdSchema = z.string().cuid();
const answersSchema = z.array(z.object({
  questionId: z.string().uuid(),
  selectedOption: z.string().min(1),
}).strict()).length(QUESTION_COUNT);

async function getQuizUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { id: true, industry: true, skills: true },
  });
  if (!user) throw new Error("User not found");
  return user;
}

async function generateQuestions(user) {
  const prompt = `
    Generate ${QUESTION_COUNT} technical interview questions for a ${
      user.industry
    } professional${
    user.skills?.length ? ` with expertise in ${user.skills.join(", ")}` : ""
  }.

    Each question should be multiple choice with 4 options.

    Return the response in this JSON format only, no additional text:
    {
      "questions": [
        {
          "question": "string",
          "options": ["string", "string", "string", "string"],
          "correctAnswer": "string",
          "explanation": "string"
        }
      ]
    }
  `;

  try {
    const quiz = await generateAIText("interview-quiz", prompt, quizSchema);
    return quiz.questions;
  } catch (error) {
    console.error("Error generating quiz:", error.message);

    return [
      {
        question: `In modern ${user.industry || "software"} development, what is the primary benefit of continuous integration (CI)?`,
        options: [
          "Eliminating the need for manual code review completely",
          "Detecting integration errors early through automated testing and builds",
          "Replacing version control systems like Git",
          "Automatically deploying untested code to production"
        ],
        correctAnswer: "Detecting integration errors early through automated testing and builds",
        explanation: "Continuous Integration automatically builds and runs tests on code changes, identifying defects as soon as they are introduced."
      },
      {
        question: "What is the primary difference between synchronous and asynchronous operations?",
        options: [
          "Synchronous operations block execution until complete; asynchronous operations allow other tasks to proceed",
          "Asynchronous operations always execute faster than synchronous operations",
          "Synchronous operations only run on server-side environments",
          "Asynchronous operations cannot handle errors"
        ],
        correctAnswer: "Synchronous operations block execution until complete; asynchronous operations allow other tasks to proceed",
        explanation: "Synchronous tasks block subsequent code execution until finished, whereas asynchronous tasks allow execution to continue in parallel."
      },
      {
        question: "Which of the following best describes the principle of least privilege in security architecture?",
        options: [
          "Users should have full root access during development",
          "Accounts and systems should only have the minimum access rights necessary to perform their functions",
          "Security policies should only apply to junior employees",
          "Encryption keys should be shared across all microservices"
        ],
        correctAnswer: "Accounts and systems should only have the minimum access rights necessary to perform their functions",
        explanation: "The principle of least privilege limits access permissions to only the essential resources required for a specific role."
      },
      {
        question: "What does the ACID acronym stand for in database management systems?",
        options: [
          "Accuracy, Consistency, Integrity, Durability",
          "Atomicity, Consistency, Isolation, Durability",
          "Availability, Concurrency, Indexing, Data",
          "Authentication, Cryptography, Identity, Directory"
        ],
        correctAnswer: "Atomicity, Consistency, Isolation, Durability",
        explanation: "ACID represents Atomicity, Consistency, Isolation, and Durability - the four key properties that guarantee reliable database transactions."
      },
      {
        question: "What is the purpose of database indexing?",
        options: [
          "To speed up data retrieval queries at the cost of additional write overhead and storage",
          "To encrypt sensitive table columns",
          "To prevent duplicate records from ever being inserted",
          "To automatically compress image and video assets"
        ],
        correctAnswer: "To speed up data retrieval queries at the cost of additional write overhead and storage",
        explanation: "Indexes create optimized search structures (like B-trees) that significantly accelerate read operations."
      },
      {
        question: "In RESTful API design, which HTTP method is typically used to update an existing resource idempotently?",
        options: [
          "POST",
          "PUT",
          "DELETE",
          "CONNECT"
        ],
        correctAnswer: "PUT",
        explanation: "PUT is designed to replace or update a resource such that identical requests produce the same outcome (idempotence)."
      },
      {
        question: "What is a deadlock in concurrent programming?",
        options: [
          "When a process consumes 100% CPU capacity",
          "A situation where two or more processes are unable to proceed because each is waiting for the other to release a resource",
          "When memory is exhausted and the operating system crashes",
          "A network timeout caused by slow internet connection"
        ],
        correctAnswer: "A situation where two or more processes are unable to proceed because each is waiting for the other to release a resource",
        explanation: "Deadlock occurs when processes hold resources while waiting for other locked resources held by another process in a circular chain."
      },
      {
        question: "Which data structure follows the First-In, First-Out (FIFO) principle?",
        options: [
          "Stack",
          "Queue",
          "Binary Search Tree",
          "Hash Table"
        ],
        correctAnswer: "Queue",
        explanation: "A Queue processes elements in the exact order they arrive: First-In, First-Out."
      },
      {
        question: "What is the primary advantage of microservices architecture over a monolithic architecture?",
        options: [
          "Easier database schema migrations across the entire application",
          "Independent deployment, scaling, and technology choices per service",
          "Lower initial infrastructure costs and zero network latency",
          "Complete elimination of distributed tracing and logging requirements"
        ],
        correctAnswer: "Independent deployment, scaling, and technology choices per service",
        explanation: "Microservices allow decoupled teams to deploy, scale, and maintain separate services independently."
      },
      {
        question: "What is the purpose of rate limiting in web applications?",
        options: [
          "To reduce the visual render time of CSS animations",
          "To control the amount of incoming requests to protect servers from overload and abusive attacks",
          "To ensure client devices download updates simultaneously",
          "To automatically purge old database records"
        ],
        correctAnswer: "To control the amount of incoming requests to protect servers from overload and abusive attacks",
        explanation: "Rate limiting prevents resource starvation, denial-of-service (DoS) attacks, and unauthorized API abuse."
      }
    ];
  }
}

export async function generateQuiz() {
  const user = await getQuizUser();
  const questions = (await generateQuestions(user)).map((question) => ({
    ...question,
    id: randomUUID(),
  }));
  const attempt = await db.assessment.create({
    data: {
      userId: user.id,
      category: PENDING_CATEGORY,
      quizScore: 0,
      questions,
    },
    select: { id: true },
  });

  return {
    attemptId: attempt.id,
    questions: questions.map(({ id, question, options }) => ({ id, question, options })),
  };
}

async function getImprovementTip(industry, questionResults) {
  const wrongAnswers = questionResults.filter((q) => !q.isCorrect);

  let improvementTip = null;
  if (wrongAnswers.length > 0) {
    const wrongQuestionsText = wrongAnswers
      .map(
        (q) =>
          `Question: "${q.question}"\nCorrect Answer: "${q.answer}"\nUser Answer: "${q.userAnswer}"`
      )
      .join("\n\n");

    const improvementPrompt = `
      The user got the following ${industry} technical interview questions wrong:

      ${wrongQuestionsText}

      Based on these mistakes, provide a concise, specific improvement tip.
      Focus on the knowledge gaps revealed by these wrong answers.
      Keep the response under 2 sentences and make it encouraging.
      Don't explicitly mention the mistakes, instead focus on what to learn/practice.
    `;

    try {
      improvementTip = await generateAIText("interview-tip", improvementPrompt);
    } catch (error) {
      console.error("Error generating improvement tip:", error);
      // Continue without improvement tip if generation fails
    }
  }

  return improvementTip;
}

export async function saveQuizResult(attemptId, answers) {
  const user = await getQuizUser();
  if (!attemptIdSchema.safeParse(attemptId).success) {
    throw new Error("Invalid quiz attempt");
  }

  const where = { id: attemptId, userId: user.id };
  const attempt = await db.assessment.findUnique({ where });
  if (attempt?.category === COMPLETED_CATEGORY) return attempt;
  if (attempt?.category !== PENDING_CATEGORY) throw new Error("Quiz attempt not found");

  const submission = answersSchema.safeParse(answers);
  if (!submission.success || submission.data.length !== attempt.questions.length) {
    throw new Error("Select one valid answer for every question");
  }
  const selections = new Map(submission.data.map(({ questionId, selectedOption }) => [questionId, selectedOption]));
  if (selections.size !== attempt.questions.length) {
    throw new Error("Select one valid answer for every question");
  }

  const questionResults = attempt.questions.map((question) => {
    const userAnswer = selections.get(question.id);
    if (!question.options.includes(userAnswer)) {
      throw new Error("Select one valid answer for every question");
    }
    return {
      question: question.question,
      answer: question.correctAnswer,
      userAnswer,
      isCorrect: question.correctAnswer === userAnswer,
      explanation: question.explanation,
    };
  });

  const correctCount = questionResults.filter(({ isCorrect }) => isCorrect).length;
  const improvementTip = await getImprovementTip(user.industry, questionResults);

  // Only the first submission can transition this row to completed.
  const update = await db.assessment.updateMany({
    where: { ...where, category: PENDING_CATEGORY },
    data: {
      category: COMPLETED_CATEGORY,
      quizScore: correctCount / questionResults.length * 100,
      questions: questionResults,
      improvementTip,
      // Historical assessment dates represent when a quiz was completed.
      createdAt: new Date(),
    },
  });

  const result = await db.assessment.findUnique({ where });
  if (result?.category !== COMPLETED_CATEGORY) throw new Error("Failed to save quiz result");
  if (update.count) revalidatePath("/interview");
  return result;
}

export async function getAssessments() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  let user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) {
    user = await checkUser();
  }
  if (!user) throw new Error("User not found");

  try {
    const assessments = await db.assessment.findMany({
      where: {
        userId: user.id,
        category: { not: PENDING_CATEGORY },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });

    return assessments;
  } catch (error) {
    console.error("Error fetching assessments:", error);
    throw new Error("Failed to fetch assessments");
  }
}
