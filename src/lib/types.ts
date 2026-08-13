export const CATEGORIES = [
  "Consistency",
  "Intelligence",
  "Fitness",
  "Religion",
  "Wellbeing",
  "Wealth",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Delta = {
  category: Category;
  points: number;
  reason: string;
};

export type ScoreResponse = {
  date: string;
  deltas: Delta[];
  comment: string;
};

/** One logged day. Stored verbatim so totals can always be recomputed. */
export type Entry = {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
  deltas: Delta[];
  comment: string;
  createdAt: number;
};

export type Totals = Record<Category, number>;

export const EMPTY_TOTALS: Totals = {
  Consistency: 0,
  Intelligence: 0,
  Fitness: 0,
  Religion: 0,
  Wellbeing: 0,
  Wealth: 0,
};

export const CATEGORY_META: Record<
  Category,
  { short: string; blurb: string; hue: number }
> = {
  Consistency: {
    short: "CON",
    blurb: "Showing up, follow-through, resisting distraction",
    hue: 265,
  },
  Intelligence: {
    short: "INT",
    blurb: "Learning, problem-solving, research",
    hue: 205,
  },
  Fitness: { short: "FIT", blurb: "Physical activity, health", hue: 8 },
  Religion: { short: "REL", blurb: "Prayer, reflection, practice", hue: 45 },
  Wellbeing: {
    short: "WEL",
    blurb: "Rest, social time, creativity, sleep",
    hue: 150,
  },
  Wealth: { short: "WLT", blurb: "Saving, investing, financial reading", hue: 95 },
};
