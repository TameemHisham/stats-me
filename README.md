# Stat Sheet

A habit tracker with no checkboxes. You write a sentence or two about your day
in plain language — "ran 5k, three hours on the project, skipped reading" — and
Claude reads it, works out which parts of your life it touched, and moves the
numbers.

Six stats, fixed forever:

| | | |
|---|---|---|
| **Consistency** | showing up, follow-through, resisting distraction |
| **Intelligence** | learning, problem-solving, research |
| **Fitness** | physical activity, exercise, health |
| **Religion** | prayer, reflection, practice |
| **Wellbeing** | rest, social time, creativity, cooking, sleep |
| **Wealth** | saving, investing, financial reading |

They roll up into one **OVR** rating, and a GitHub-style activity heatmap shows
the rhythm the stat bars can't — which weeks you actually showed up.

**Rest is not failure.** A deliberate day off scores zero, never negative. Only
admitted self-sabotage — "no excuse, I was just lazy" — costs you points. The
difference is intent, and the model is told to read for it and to default to
zero when it can't tell.

## Getting it running

```bash
npm install
cp .env.local.example .env.local   # paste your Anthropic API key
npm run dev
```

Open <http://localhost:3000>. That's it — the SQLite database creates itself at
`data/habits.db` on the first request. Both `data/` and `.env.local` are
gitignored, so your journal and your key stay on your machine.

| Variable | Required | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Read server-side only, never sent to the browser. |
| `DATABASE_PATH` | no | Defaults to `./data/habits.db`. |

## How a day gets scored

Your entry goes to Claude with a rubric, and each affected category comes back
with a point change and a one-line reason. Categories you didn't touch are
simply left out.

| Points | Meaning |
|---|---|
| **+1** | light or casual — under 30 minutes |
| **+2** | moderate — 30 min to 1.5 hours |
| **+3** | solid — 1.5 to 3 focused hours |
| **+4** | strong — 3+ hours, high quality |
| **+5** | exceptional — rare, standout days only |
| **0** | not mentioned, or deliberate rest |
| **−1** | mild slip — procrastinated, low-effort excuse |
| **−2** | clear avoidance — admitted laziness |
| **−3** | a repeated pattern you named yourself |

One activity can move several stats at once: three hours on a coding project is
Consistency **+3** and Intelligence **+2**. A single entry can never move one
category by more than +5 or −3.

Every entry also comes back with a one-sentence comment about that specific day
— what it noticed, not generic encouragement.

## Levelling

Points accumulate per category and map onto a 0–100 stat through a deliberately
non-linear curve:

| Stat range | Points to climb it | Running total |
|---|---|---|
| 0 → 50 | 100 | 100 |
| 50 → 80 | 300 | 400 |
| 80 → 100 | 600 | 1000 |

The first fifty points are cheap and the last twenty are brutal — early progress
feels fast, and staying at the top costs real effort.

**OVR is the geometric mean of all six stats**, not the average. That choice is
the whole design: an average lets you paper over a dead category with a strong
one, a geometric mean won't. Five stats at 50 with one at 0 gives you an OVR of
**26**, not 42. You can't out-train a life you're neglecting elsewhere.

## The activity heatmap

One square per day, coloured by that day's net points.

- **Green**, brighter the more you earned
- **Red** for a net-negative day — visible rather than blank, because a graph
  that hides the bad days is lying to you
- **Grey** for a day you logged that moved nothing
- **Faint** for a day you never logged at all

Hover any square for that day's comment and point breakdown.
