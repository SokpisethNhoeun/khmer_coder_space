/**
 * Model provider selection (§8, §10). AI_PROVIDER picks the SDK; AI_MODEL_CUSTOMER / AI_MODEL_ADMIN pick the model id.
 * Errors name the missing variable — never its value. The API key is never logged or returned.
 */
import type { LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { getEnv } from "@shop/core";

export type ModelTier = "customer" | "staff";

export type ProviderName = "anthropic" | "openai" | "google" | "openai-compatible";

export class AiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiConfigError";
  }
}

/** True when an AI key is configured (else the harness uses the fast path + menu fallback only). */
export function isAiConfigured(): boolean {
  try {
    return Boolean(getEnv().AI_API_KEY);
  } catch {
    return false;
  }
}

export function providerName(): ProviderName {
  return getEnv().AI_PROVIDER;
}

/** Model for a tier: customers → AI_MODEL_CUSTOMER, admin/reseller → AI_MODEL_ADMIN. Throws AiConfigError naming the missing var. */
export function getModel(tier: ModelTier): LanguageModel {
  const env = getEnv();
  const apiKey = env.AI_API_KEY;
  if (!apiKey) throw new AiConfigError("AI_API_KEY is not set");
  const modelId = tier === "customer" ? env.AI_MODEL_CUSTOMER : env.AI_MODEL_ADMIN;
  if (!modelId) throw new AiConfigError(tier === "customer" ? "AI_MODEL_CUSTOMER is not set" : "AI_MODEL_ADMIN is not set");
  const baseURL = env.AI_BASE_URL;

  switch (env.AI_PROVIDER) {
    case "anthropic":
      return createAnthropic({ apiKey, ...(baseURL ? { baseURL } : {}) })(modelId);
    case "openai":
      return createOpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) })(modelId);
    case "google":
      return createGoogleGenerativeAI({ apiKey, ...(baseURL ? { baseURL } : {}) })(modelId);
    case "openai-compatible":
      if (!baseURL) throw new AiConfigError("AI_BASE_URL is required when AI_PROVIDER=openai-compatible");
      return createOpenAICompatible({ name: "openai-compatible", baseURL, apiKey })(modelId);
    default: {
      const never: never = env.AI_PROVIDER;
      throw new AiConfigError(`AI_PROVIDER is not supported: ${String(never)}`);
    }
  }
}

/** Provider options for the fixed system prompt: Anthropic prompt caching (ignored by other providers). */
export function systemProviderOptions(): { anthropic: { cacheControl: { type: "ephemeral" } } } | undefined {
  return providerName() === "anthropic" ? { anthropic: { cacheControl: { type: "ephemeral" } } } : undefined;
}

/** Safe error code for AiLog.errorCode — a short class/code name, never a message that could echo a key. */
export function providerErrorCode(e: unknown): string {
  if (e instanceof AiConfigError) return "AI_CONFIG";
  if (typeof e === "object" && e !== null) {
    const o = e as { name?: unknown; statusCode?: unknown; code?: unknown };
    if (o.name === "AbortError" || o.name === "TimeoutError") return "TIMEOUT";
    const status = typeof o.statusCode === "number" ? `_${o.statusCode}` : "";
    const name = typeof o.name === "string" ? o.name : typeof o.code === "string" ? o.code : "Error";
    return `${name.replace(/[^A-Za-z0-9_]/g, "").slice(0, 40) || "Error"}${status}`;
  }
  return "UNKNOWN";
}
