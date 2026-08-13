import { CATEGORIES, EMPTY_TOTALS, type Entry, type Totals } from "./types";

/**
 * Non-linear leveling curve. Cumulative points -> stat value (0-100).
 *
 *   0 -> 50   costs 100 points   (cumulative 100)
 *  50 -> 80   costs 300 points   (cumulative 400)
 *  80 -> 100  costs 600 points   (cumulative 1000)
 *
 * Fast early, grindy late.
 */
export const CURVE = [
  { points: 100, from: 0, to: 50 },
  { points: 300, from: 50, to: 80 },
  { points: 600, from: 80, to: 100 },
] as const;

export const MAX_POINTS = CURVE.reduce((sum, band) => sum + band.points, 0); // 1000

export function statFromPoints(rawPoints: number): number {
  const points = Math.max(0, rawPoints);
  let remaining = points;

  for (const band of CURVE) {
    if (remaining <= band.points) {
      const progress = remaining / band.points;
      return band.from + (band.to - band.from) * progress;
    }
    remaining -= band.points;
  }
  return 100;
}

/** Points needed to reach a given stat value — inverse of statFromPoints. */
export function pointsForStat(stat: number): number {
  const target = Math.min(100, Math.max(0, stat));
  let consumed = 0;

  for (const band of CURVE) {
    if (target <= band.to) {
      const progress = (target - band.from) / (band.to - band.from);
      return consumed + band.points * progress;
    }
    consumed += band.points;
  }
  return MAX_POINTS;
}

/** Progress within the current band, for the XP bar. */
export function bandProgress(rawPoints: number) {
  const points = Math.max(0, rawPoints);
  let remaining = points;

  for (let i = 0; i < CURVE.length; i++) {
    const band = CURVE[i];
    if (remaining <= band.points) {
      return {
        bandIndex: i,
        into: remaining,
        needed: band.points,
        ratio: remaining / band.points,
        nextMilestone: band.to,
      };
    }
    remaining -= band.points;
  }

  const last = CURVE[CURVE.length - 1];
  return {
    bandIndex: CURVE.length - 1,
    into: last.points,
    needed: last.points,
    ratio: 1,
    nextMilestone: 100,
  };
}

/**
 * OVR = geometric mean of the six stats.
 * Each stat is floored at 1 so a single neglected category can't zero the whole
 * thing out — it just drags hard, which is the point.
 */
export const STAT_FLOOR = 1;

export function computeOvr(stats: Record<string, number>): number {
  const values = CATEGORIES.map((c) => Math.max(STAT_FLOOR, stats[c] ?? 0));
  const logSum = values.reduce((sum, v) => sum + Math.log(v), 0);
  return Math.exp(logSum / values.length);
}

export function totalsFromEntries(entries: Entry[]): Totals {
  const totals: Totals = { ...EMPTY_TOTALS };
  for (const entry of entries) {
    for (const delta of entry.deltas) {
      if (delta.category in totals) {
        totals[delta.category] += delta.points;
      }
    }
  }
  return totals;
}

export function statsFromTotals(totals: Totals): Totals {
  const stats = { ...EMPTY_TOTALS };
  for (const category of CATEGORIES) {
    stats[category] = statFromPoints(totals[category]);
  }
  return stats;
}

/** Rough FIFA-ish tier label for the OVR badge. */
export function ovrTier(ovr: number): { label: string; hue: number } {
  if (ovr >= 85) return { label: "ELITE", hue: 45 };
  if (ovr >= 70) return { label: "STRONG", hue: 150 };
  if (ovr >= 50) return { label: "SOLID", hue: 205 };
  if (ovr >= 30) return { label: "RISING", hue: 265 };
  return { label: "ROOKIE", hue: 220 };
}
