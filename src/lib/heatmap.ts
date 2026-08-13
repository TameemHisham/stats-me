import type { Entry } from "./types";

export type DaySummary = {
  date: string;
  /** Sum of positive point changes that day, across every category. */
  positive: number;
  /** Sum of negative point changes that day (a negative number). */
  negative: number;
  net: number;
  entries: Entry[];
};

export type Cell =
  | { kind: "future"; date: string }
  | { kind: "empty"; date: string }
  | { kind: "logged"; date: string; day: DaySummary };

export type Week = { key: string; cells: Cell[] };

export type Calendar = {
  weeks: Week[];
  /** Column index -> month label, only where the month changes. */
  monthLabels: { column: number; label: string }[];
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Indexed by Date#getDay(), which is Sunday-first.
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Parses YYYY-MM-DD as a *local* date — `new Date(str)` would treat it as UTC. */
export function parseISO(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

/** Monday-first weekday index: Mon = 0 … Sun = 6. */
function mondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function summarizeDays(entries: Entry[]): Map<string, DaySummary> {
  const days = new Map<string, DaySummary>();

  for (const entry of entries) {
    const day = days.get(entry.date) ?? {
      date: entry.date,
      positive: 0,
      negative: 0,
      net: 0,
      entries: [],
    };

    for (const delta of entry.deltas) {
      if (delta.points > 0) day.positive += delta.points;
      else day.negative += delta.points;
      day.net += delta.points;
    }

    day.entries.push(entry);
    days.set(entry.date, day);
  }

  return days;
}

export function buildCalendar(
  entries: Entry[],
  todayIso: string,
  weekCount = 26,
): Calendar {
  const days = summarizeDays(entries);
  const today = parseISO(todayIso);

  // Grid runs Mon-Sun down each column, ending with the week containing today.
  const lastSunday = addDays(today, 6 - mondayIndex(today));
  const firstMonday = addDays(lastSunday, -(weekCount * 7 - 1));

  const weeks: Week[] = [];
  const monthLabels: { column: number; label: string }[] = [];
  let previousMonth = -1;

  for (let column = 0; column < weekCount; column++) {
    const weekStart = addDays(firstMonday, column * 7);
    const cells: Cell[] = [];

    for (let row = 0; row < 7; row++) {
      const date = addDays(weekStart, row);
      const iso = toISO(date);

      if (date > today) {
        cells.push({ kind: "future", date: iso });
        continue;
      }

      const day = days.get(iso);
      cells.push(day ? { kind: "logged", date: iso, day } : { kind: "empty", date: iso });
    }

    // Label a column when its month differs from the previous column's.
    if (weekStart.getMonth() !== previousMonth) {
      previousMonth = weekStart.getMonth();
      monthLabels.push({ column, label: MONTHS[previousMonth] });
    }

    weeks.push({ key: toISO(weekStart), cells });
  }

  return { weeks, monthLabels };
}

/**
 * Intensity bucket for a logged day. Negative days get their own scale rather
 * than reading as "nothing happened" — a blank square would hide them.
 */
export function cellLevel(day: DaySummary): {
  tone: "negative" | "neutral" | "positive";
  level: 0 | 1 | 2 | 3 | 4;
} {
  if (day.net < 0) {
    const magnitude = Math.abs(day.net);
    if (magnitude >= 6) return { tone: "negative", level: 4 };
    if (magnitude >= 4) return { tone: "negative", level: 3 };
    if (magnitude >= 2) return { tone: "negative", level: 2 };
    return { tone: "negative", level: 1 };
  }

  // Logged, but nothing moved — deliberately distinct from an unlogged day.
  if (day.positive === 0) return { tone: "neutral", level: 0 };

  if (day.positive >= 10) return { tone: "positive", level: 4 };
  if (day.positive >= 6) return { tone: "positive", level: 3 };
  if (day.positive >= 3) return { tone: "positive", level: 2 };
  return { tone: "positive", level: 1 };
}

/**
 * Formatted without `toLocaleDateString`, deliberately. Locale formatting
 * resolves against the server's locale during SSR and the browser's on
 * hydration ("Feb 16, 2026" vs "16 Feb 2026"), which React reports as a
 * hydration mismatch. Fixed tables render identically on both sides.
 */
export function formatDayLabel(iso: string): string {
  const date = parseISO(iso);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}
