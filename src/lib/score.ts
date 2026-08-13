import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { SCORE_SCHEMA, SYSTEM_PROMPT } from "./prompt";
import { CATEGORIES, type Delta, type ScoreResponse } from "./types";

// Swap this for "claude-sonnet-5" if the rest-vs-laziness calls come out wrong —
// that distinction is the hardest judgment in the prompt.
const MODEL = "claude-haiku-4-5";

/** Thrown for conditions the caller should surface to the user verbatim. */
export class ScoringError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ScoringError";
  }
}

export async function scoreEntry(
  text: string,
  date: string,
): Promise<ScoreResponse> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new ScoringError(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local.",
      500,
    );
  }

  const client = new Anthropic();

  let message;
  try {
    message = await client.messages.create({
      model: MODEL,
      max_tokens: 1000,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          // The system prompt is byte-stable across every request, so it caches.
          cache_control: { type: "ephemeral" },
        },
      ],
      output_config: { format: { type: "json_schema", schema: SCORE_SCHEMA } },
      messages: [
        { role: "user", content: `Date: ${date}\n\nEntry: ${text.trim()}` },
      ],
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      throw new ScoringError("Rate limited. Wait a moment and try again.", 429);
    }
    if (error instanceof Anthropic.AuthenticationError) {
      throw new ScoringError("Invalid ANTHROPIC_API_KEY.", 500);
    }
    if (error instanceof Anthropic.APIError) {
      throw new ScoringError(`Anthropic API error (${error.status}).`, 502);
    }
    throw error;
  }

  if (message.stop_reason === "refusal") {
    throw new ScoringError("The model declined to score this entry.", 422);
  }
  if (message.stop_reason === "max_tokens") {
    throw new ScoringError("Scoring was cut off. Try a shorter entry.", 502);
  }

  const block = message.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") {
    throw new ScoringError("Model returned no scoring output.", 502);
  }

  const parsed = JSON.parse(block.text) as ScoreResponse;

  // The schema constrains shape, not semantics — still drop anything odd.
  const deltas: Delta[] = (parsed.deltas ?? [])
    .filter((d) => CATEGORIES.includes(d.category) && d.points !== 0)
    .map((d) => ({
      category: d.category,
      points: Math.max(-3, Math.min(5, Math.round(d.points))),
      reason: String(d.reason ?? "").slice(0, 300),
    }));

  // One delta per category — collapse duplicates rather than double-counting.
  const seen = new Set<string>();
  const unique = deltas.filter((d) => {
    if (seen.has(d.category)) return false;
    seen.add(d.category);
    return true;
  });

  return {
    date,
    deltas: unique,
    comment: String(parsed.comment ?? "").slice(0, 500),
  };
}
