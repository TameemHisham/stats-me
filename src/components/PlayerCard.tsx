"use client";

import { bandProgress, ovrTier } from "@/lib/stats";
import { CATEGORIES, CATEGORY_META, type Totals } from "@/lib/types";

type Props = {
  ovr: number;
  stats: Totals;
  totals: Totals;
  /** Points gained/lost per category on the most recent entry, for the flash. */
  lastDeltas: Partial<Totals>;
  entryCount: number;
};

export function PlayerCard({ ovr, stats, totals, lastDeltas, entryCount }: Props) {
  const tier = ovrTier(ovr);

  return (
    <section
      className="rounded-2xl border border-border bg-surface/80 p-6 backdrop-blur"
      aria-label="Current stats"
    >
      <div className="flex items-start gap-5">
        <div
          className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border"
          style={{
            borderColor: `hsl(${tier.hue} 70% 45%)`,
            background: `linear-gradient(160deg, hsl(${tier.hue} 55% 22%), hsl(${tier.hue} 45% 12%))`,
          }}
        >
          <span className="font-mono text-4xl font-bold tabular-nums leading-none">
            {Math.round(ovr)}
          </span>
          <span
            className="mt-1 text-[10px] font-semibold tracking-[0.18em]"
            style={{ color: `hsl(${tier.hue} 80% 72%)` }}
          >
            {tier.label}
          </span>
        </div>

        <div className="min-w-0 pt-1">
          <h2 className="text-xl font-semibold">Overall</h2>
          <p className="mt-1 text-sm text-muted">
            Geometric mean of all six stats — one neglected category drags the
            whole rating down.
          </p>
          <p className="mt-2 font-mono text-xs text-muted">
            {entryCount} {entryCount === 1 ? "day" : "days"} logged
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {CATEGORIES.map((category) => (
          <StatRow
            key={category}
            category={category}
            stat={stats[category]}
            points={totals[category]}
            delta={lastDeltas[category]}
          />
        ))}
      </div>
    </section>
  );
}

function StatRow({
  category,
  stat,
  points,
  delta,
}: {
  category: (typeof CATEGORIES)[number];
  stat: number;
  points: number;
  delta?: number;
}) {
  const meta = CATEGORY_META[category];
  const band = bandProgress(points);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2 min-w-0">
          <span
            className="font-mono text-[11px] font-bold tracking-wider"
            style={{ color: `hsl(${meta.hue} 70% 68%)` }}
          >
            {meta.short}
          </span>
          <span className="truncate text-sm">{category}</span>
          {delta != null && delta !== 0 && (
            <span
              className={`rise font-mono text-xs font-semibold ${
                delta > 0 ? "text-positive" : "text-negative"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </span>
          )}
        </div>
        <span className="font-mono text-sm tabular-nums">
          {Math.round(stat)}
          <span className="text-muted"> / 100</span>
        </span>
      </div>

      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${Math.max(1.5, stat)}%`,
            background: `linear-gradient(90deg, hsl(${meta.hue} 65% 42%), hsl(${meta.hue} 80% 62%))`,
          }}
        />
      </div>

      <p className="mt-1 font-mono text-[11px] text-muted">
        {Math.max(0, Math.round(points))} pts &middot;{" "}
        {stat >= 100
          ? "maxed"
          : `${Math.ceil(band.needed - band.into)} to ${band.nextMilestone}`}
      </p>
    </div>
  );
}
