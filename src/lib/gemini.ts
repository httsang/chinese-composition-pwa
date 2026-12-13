import { GoogleGenAI } from "@google/genai";

const DEPRECATED_MODELS = new Set(["gemini-2.5-flash", "gemini-2.0-flash"]);

const configuredModel = process.env.GEMINI_MODEL?.trim();

export const GEMINI_MODEL =
  configuredModel && !DEPRECATED_MODELS.has(configuredModel)
    ? configuredModel
    : "gemini-3.5-flash-lite";

export function hasGeminiApiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your_gemini_api_key_here");
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  return new GoogleGenAI({ apiKey });
}

export function extractJsonFromText<T>(raw: string): T {
  const trimmed = raw.trim();
  // Strip optional markdown code fences
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as T;
    }
    throw new Error("Failed to parse JSON from Gemini response");
  }
}
