// Pricing last updated: 2026-05-01
// Source: https://www.anthropic.com/pricing
// Rates in USD per 1,000,000 tokens.
// MANUAL update path: edit this file and bump PRICING_LAST_UPDATED in src/config.ts.

import { reportUnknownModel } from "./sessions.js";
import type { ModelPricing, Turn } from "./types.js";

const OPUS: ModelPricing = {
  input: 15,
  cacheRead: 1.5,
  cacheWrite5m: 18.75,
  cacheWrite1h: 30,
  output: 75,
};
const SONNET: ModelPricing = {
  input: 3,
  cacheRead: 0.3,
  cacheWrite5m: 3.75,
  cacheWrite1h: 6,
  output: 15,
};
const HAIKU: ModelPricing = {
  input: 1,
  cacheRead: 0.1,
  cacheWrite5m: 1.25,
  cacheWrite1h: 2,
  output: 5,
};

export const MODEL_PRICING: Record<string, ModelPricing> = {
  "claude-opus-4-7": OPUS,
  "claude-opus-4-6": OPUS,
  "claude-opus-4-5": OPUS,
  "claude-sonnet-4-6": SONNET,
  "claude-sonnet-4-5": SONNET,
  "claude-haiku-4-5": HAIKU,
};

function lookup(model: string): ModelPricing | null {
  if (MODEL_PRICING[model]) return MODEL_PRICING[model];
  // tolerate sonnet/haiku id variants (e.g. "claude-haiku-4-5")
  const stripped = model.replace(/-\d{8}$/, "");
  if (MODEL_PRICING[stripped]) return MODEL_PRICING[stripped];
  return null;
}

export function costForTurn(turn: Turn): number {
  const rate = lookup(turn.model);
  if (!rate) {
    reportUnknownModel(turn.model);
    return 0;
  }
  return (
    (turn.inputTokens * rate.input +
      turn.cacheCreation5m * rate.cacheWrite5m +
      turn.cacheCreation1h * rate.cacheWrite1h +
      turn.cacheReadTokens * rate.cacheRead +
      turn.outputTokens * rate.output) /
    1_000_000
  );
}

export function cacheHitRatio(turn: Turn): number {
  const denom = turn.cacheReadTokens + turn.cacheCreationTokens + turn.inputTokens;
  if (denom === 0) return 0;
  return turn.cacheReadTokens / denom;
}
