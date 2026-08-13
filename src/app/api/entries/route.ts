import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { ScoringError, scoreEntry } from "@/lib/score";
import { store } from "@/lib/store";
import type { Entry } from "@/lib/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT_LENGTH = 8000;

export async function GET() {
  try {
    return NextResponse.json({ entries: await store.list() });
  } catch (error) {
    console.error("Failed to list entries:", error);
    return NextResponse.json(
      { error: "Could not read saved entries." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request));
  if (!limit.ok) {
    return NextResponse.json(
      { error: `Too many entries. Try again in ${limit.retryAfter}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const { text, date } = (body ?? {}) as { text?: unknown; date?: unknown };

  if (typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json(
      { error: "`text` is required and must be a non-empty string." },
      { status: 400 },
    );
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Entry is too long (${MAX_TEXT_LENGTH} character limit).` },
      { status: 400 },
    );
  }
  if (typeof date !== "string" || !DATE_RE.test(date)) {
    return NextResponse.json(
      { error: "`date` is required and must be YYYY-MM-DD." },
      { status: 400 },
    );
  }

  try {
    const scored = await scoreEntry(text, date);

    const entry: Entry = {
      id: randomUUID(),
      date,
      text: text.trim(),
      deltas: scored.deltas,
      comment: scored.comment,
      createdAt: Date.now(),
    };

    await store.create(entry);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    if (error instanceof ScoringError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Failed to create entry:", error);
    return NextResponse.json({ error: "Could not save entry." }, { status: 500 });
  }
}
