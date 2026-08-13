"use client";

import { useMemo, useState } from "react";
import {
  buildCalendar,
  cellLevel,
  formatDayLabel,
  type Cell,
  type DaySummary,
} from "@/lib/heatmap";
import { CATEGORY_META, type Entry } from "@/lib/types";

const WEEKS = 26;
// Sized so half a year of columns fits the sidebar without horizontal scroll.
const CELL = 11;
const GAP = 3;

const POSITIVE_FILL = [
  "", // level 0 unused for the positive tone
  "hsl(150 45% 22%)",
  "hsl(150 52% 32%)",
  "hsl(150 62% 44%)",
  "hsl(150 72% 58%)",
];

const NEGATIVE_FILL = [
  "",
  "hsl(6 45% 28%)",
  "hsl(6 55% 38%)",
  "hsl(6 65% 50%)",
  "hsl(6 75% 62%)",
];

type Hover = { day: DaySummary; x: number; y: number } | null;

export function ActivityHeatmap({
  entries,
  todayIso,
}: {
  entries: Entry[];
  todayIso: string;
}) {
  const [hover, setHover] = useState<Hover>(null);
  const calendar = useMemo(
    () => buildCalendar(entries, todayIso, WEEKS),
    [entries, todayIso],
  );

  return (
    <section className="rounded-2xl border border-border bg-surface/80 p-5 backdrop-blur">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Activity</h2>
        <p className="font-mono text-[11px] text-muted">last {WEEKS} weeks</p>
      </div>

      <div className="mt-4 overflow-x-auto pb-1">
        <div className="flex gap-2" style={{ minWidth: "min-content" }}>
          <DayLabels />

          <div>
            <MonthLabels
              labels={calendar.monthLabels}
              weekCount={calendar.weeks.length}
            />

            <div className="flex" style={{ gap: GAP }}>
              {calendar.weeks.map((week) => (
                <div
                  key={week.key}
                  className="flex flex-col"
                  style={{ gap: GAP }}
                >
                  {week.cells.map((cell) => (
                    <HeatCell
                      key={cell.date}
                      cell={cell}
                      onHover={setHover}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Legend />

      {hover && <Tooltip hover={hover} />}
    </section>
  );
}

function HeatCell({
  cell,
  onHover,
}: {
  cell: Cell;
  onHover: (hover: Hover) => void;
}) {
  if (cell.kind === "future") {
    return <div style={{ width: CELL, height: CELL }} aria-hidden />;
  }

  if (cell.kind === "empty") {
    return (
      <div
        style={{ width: CELL, height: CELL }}
        className="rounded-[3px] bg-surface-2/60"
        title={`${formatDayLabel(cell.date)} — no entry`}
        aria-hidden
      />
    );
  }

  const { tone, level } = cellLevel(cell.day);
  const background =
    tone === "positive"
      ? POSITIVE_FILL[level]
      : tone === "negative"
        ? NEGATIVE_FILL[level]
        : "hsl(230 15% 32%)"; // logged, but nothing moved

  return (
    <button
      type="button"
      style={{ width: CELL, height: CELL, background }}
      className="rounded-[3px] outline-none ring-offset-1 ring-offset-surface transition hover:ring-2 hover:ring-white/50 focus-visible:ring-2 focus-visible:ring-accent"
      aria-label={`${formatDayLabel(cell.date)}: ${describe(cell.day)}`}
      onMouseEnter={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        onHover({ day: cell.day, x: rect.left + rect.width / 2, y: rect.top });
      }}
      onFocus={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        onHover({ day: cell.day, x: rect.left + rect.width / 2, y: rect.top });
      }}
      onMouseLeave={() => onHover(null)}
      onBlur={() => onHover(null)}
    />
  );
}

function describe(day: DaySummary): string {
  if (day.positive === 0 && day.negative === 0) return "logged, no stat change";
  const parts: string[] = [];
  if (day.positive > 0) parts.push(`+${day.positive}`);
  if (day.negative < 0) parts.push(`${day.negative}`);
  return `${parts.join(" / ")} points`;
}

function DayLabels() {
  // Only Mon/Wed/Fri are labelled, same as GitHub — all seven would not fit.
  const rows = ["Mon", "", "Wed", "", "Fri", "", ""];
  return (
    <div
      className="flex flex-col pt-4.5"
      style={{ gap: GAP }}
      aria-hidden
    >
      {rows.map((label, index) => (
        <div
          key={index}
          style={{ height: CELL }}
          className="flex items-center pr-1 font-mono text-[9px] leading-none text-muted"
        >
          {label}
        </div>
      ))}
    </div>
  );
}

function MonthLabels({
  labels,
  weekCount,
}: {
  labels: { column: number; label: string }[];
  weekCount: number;
}) {
  return (
    <div
      className="relative mb-1 h-3.5"
      style={{ width: weekCount * (CELL + GAP) - GAP }}
      aria-hidden
    >
      {labels.map(({ column, label }) => (
        <span
          key={`${label}-${column}`}
          className="absolute top-0 font-mono text-[10px] text-muted"
          style={{ left: column * (CELL + GAP) }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function Legend() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[10px] text-muted">
      <div className="flex items-center gap-1.5">
        <span>less</span>
        {POSITIVE_FILL.slice(1).map((fill) => (
          <span
            key={fill}
            className="rounded-[3px]"
            style={{ width: 10, height: 10, background: fill }}
          />
        ))}
        <span>more</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="rounded-[3px]"
          style={{ width: 10, height: 10, background: NEGATIVE_FILL[3] }}
        />
        <span>negative</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="rounded-[3px]"
          style={{ width: 10, height: 10, background: "hsl(230 15% 32%)" }}
        />
        <span>no change</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="rounded-[3px] bg-surface-2/60" style={{ width: 10, height: 10 }} />
        <span>not logged</span>
      </div>
    </div>
  );
}

function Tooltip({ hover }: { hover: NonNullable<Hover> }) {
  const { day, x, y } = hover;
  const comment = day.entries.find((entry) => entry.comment)?.comment;

  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 w-64 -translate-x-1/2 -translate-y-full rounded-xl border border-border bg-surface-2 p-3 shadow-xl"
      style={{ left: x, top: y - 8 }}
    >
      <p className="font-mono text-[11px] text-muted">
        {formatDayLabel(day.date)}
      </p>

      {comment && (
        <p className="mt-1.5 text-xs italic leading-relaxed text-foreground/90">
          {comment}
        </p>
      )}

      {day.entries.flatMap((entry) => entry.deltas).length === 0 ? (
        <p className="mt-2 font-mono text-[11px] text-muted">No stat change.</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {day.entries.flatMap((entry) =>
            entry.deltas.map((delta) => (
              <li
                key={`${entry.id}-${delta.category}`}
                className="flex items-baseline gap-2 font-mono text-[11px]"
              >
                <span
                  className={`w-6 shrink-0 text-right font-semibold ${
                    delta.points > 0 ? "text-positive" : "text-negative"
                  }`}
                >
                  {delta.points > 0 ? `+${delta.points}` : delta.points}
                </span>
                <span
                  className="font-bold"
                  style={{
                    color: `hsl(${CATEGORY_META[delta.category].hue} 70% 68%)`,
                  }}
                >
                  {CATEGORY_META[delta.category].short}
                </span>
              </li>
            )),
          )}
        </ul>
      )}

      {day.entries.length > 1 && (
        <p className="mt-2 font-mono text-[10px] text-muted">
          {day.entries.length} entries this day
        </p>
      )}
    </div>
  );
}
