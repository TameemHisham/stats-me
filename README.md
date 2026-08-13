# Stat Sheet

Write down what you did today in plain language. Claude reads it and moves six
stats — Consistency, Intelligence, Fitness, Religion, Wellbeing, Wealth — which
roll up into a single OVR rating.

Rest is not failure. A deliberate day off scores zero, not negative. Only
admitted self-sabotage costs points.

## Setup

```bash
npm install
cp .env.local.example .env.local   # add your Anthropic API key
npm run dev
```

The SQLite database is created automatically at `data/habits.db` on first
request. It is gitignored — it contains your journal entries.

| Variable | Required | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Server-side only. Never prefix with `NEXT_PUBLIC_`. |
| `DATABASE_PATH` | no | Defaults to `./data/habits.db`. |

## How scoring works

`src/lib/prompt.ts` holds the system prompt and the JSON schema the model is
constrained to. Because scoring uses [structured outputs], the response is
guaranteed to parse — there is no fence-stripping or repair logic. The `points`
field is an enum of `-3…-1, 1…5`, so the ±cap and the omit-zero rule are
enforced by the API rather than by application code.

The model is `claude-haiku-4-5`. If the rest-vs-laziness judgment starts coming
out wrong, change `MODEL` in `src/lib/score.ts` to `claude-sonnet-5`.

[structured outputs]: https://platform.claude.com/docs/en/build-with-claude/structured-outputs

## The leveling curve

Points accumulate per category and map to a 0–100 stat through a deliberately
non-linear curve:

| Stat range | Points to climb it |
|---|---|
| 0 → 50 | 100 |
| 50 → 80 | 300 |
| 80 → 100 | 600 |

Fast early, grindy late. OVR is the geometric mean of all six stats with a floor
of 1, so one neglected category drags the whole rating down instead of being
averaged away — five stats at 50 with one at 0 gives an OVR of 26, not 42.

## Storage

Entries are the single source of truth; totals are recomputed from them on every
render, so there is no derived state to keep in sync.

`src/lib/store/index.ts` defines an `EntryStore` interface with a local SQLite
implementation behind it. To move to hosted storage (Turso/libSQL, Postgres),
write one new implementation and change the export — no route or UI changes.

## Deploying

Read this before putting it on the internet.

- **Plain SQLite does not survive serverless.** On Vercel and similar platforms
  the filesystem is ephemeral and not shared across instances, so `data/habits.db`
  is silently wiped between deploys. Swap the store for Turso/libSQL or Postgres
  first.
- **There is no authentication.** Anyone who can reach `POST /api/entries` can
  spend your API credits and write to your journal, and anyone who can reach
  `GET /api/entries` can read it. The built-in rate limiter is in-process only —
  it resets on restart and does not coordinate across instances, so it is a
  guard against runaway loops, not an access control. Put real auth in front of
  the API before exposing it.
- **Never commit `data/` or `.env.local`.** Both are gitignored; keep them that
  way.
