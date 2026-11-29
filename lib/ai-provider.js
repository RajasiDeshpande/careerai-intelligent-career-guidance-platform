import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";

const TIMEOUT_MS = 30_000;

async function requestGemini(prompt, signal) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("Missing Gemini configuration");

  const model = new GoogleGenerativeAI(key).getGenerativeModel({ model: "gemini-3.1-flash-lite" });
  const { response } = await model.generateContent(prompt, { signal });
  const finish = response.candidates?.[0]?.finishReason;
  if (finish && finish !== "STOP") throw new Error("Incomplete Gemini response");
  return response.text();
}

async function requestOpenRouter(prompt, signal, outputTokens) {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_MODEL?.trim();
  if (!key || !model) throw new Error("Missing OpenRouter configuration");

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, max_tokens: outputTokens, messages: [{ role: "user", content: prompt }] }),
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok) throw new Error("OpenRouter request failed");
  const completion = await response.json();
  const choice = completion.choices?.[0];
  if (completion.error || choice?.finish_reason !== "stop" || choice.message?.refusal) {
    throw new Error("Incomplete OpenRouter response");
  }
  return choice.message?.content;
}

// Both providers must satisfy the same feature contract before their result is used.
export async function generateAIText(feature, prompt, jsonSchema) {
  for (const [provider, request] of [["Gemini", requestGemini], ["OpenRouter", requestOpenRouter]]) {
    try {
      const response = await request(prompt, AbortSignal.timeout(TIMEOUT_MS), jsonSchema ? 4096 : 1024);
      if (typeof response !== "string" || !response.trim()) throw new Error("Empty AI response");
      const text = response.trim();
      let result = text;
      if (jsonSchema) {
        const json = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)?.[1] ?? text;
        result = jsonSchema.parse(JSON.parse(json));
      }
      console.info(`[CareerAI AI] ${feature} served by ${provider}`);
      return result;
    } catch {
      // Provider exceptions can contain request metadata, credentials or generated content.
      console.warn(`[CareerAI AI] ${feature} failed with ${provider}`);
    }
  }
  throw new Error("AI providers are unavailable for this request");
}
