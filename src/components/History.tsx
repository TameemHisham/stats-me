"use client";

import { CATEGORY_META, type Entry } from "@/lib/types";

type Props = {
  entries: Entry[];
  onDelete: (id: string) => void;
};

export function History({ entries, onDelete }: Props) {
  if (entries.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
        No days logged yet. Write what you did above and the stats start moving.
      </p>
    );
  }

  return (
    // Bounded scroll region: the list scrolls inside its own panel instead of
    // stretching the page as entries pile up.
    <div className="scroll-visible max-h-[65vh] overflow-y-scroll overscroll-contain rounded-2xl border border-border bg-surface/40 p-3 lg:max-h-none lg:h-full">
      <ol className="space-y-3">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="rounded-2xl border border-border bg-surface/70 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-xs text-muted">{entry.date}</span>
              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                aria-label={`Delete entry for ${entry.date}`}
                className="rounded px-2 py-0.5 text-xs text-muted transition hover:bg-negative/10 hover:text-negative"
              >
                Delete
              </button>
            </div>

            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
              {entry.text}
            </p>

            {entry.comment && (
              <p className="mt-3 border-l-2 border-accent/40 pl-3 text-sm italic leading-relaxed text-muted">
                {entry.comment}
              </p>
            )}

            {entry.deltas.length === 0 ? (
              <p className="mt-3 font-mono text-[11px] text-muted">
                No stat changes — scored as a neutral day.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {entry.deltas.map((delta) => (
                  <li
                    key={delta.category}
                    className="flex items-baseline gap-2 text-xs"
                  >
                    <span
                      className={`w-8 shrink-0 text-right font-mono font-semibold ${
                        delta.points > 0 ? "text-positive" : "text-negative"
                      }`}
                    >
                      {delta.points > 0 ? `+${delta.points}` : delta.points}
                    </span>
                    <span
                      className="w-9 shrink-0 font-mono font-bold"
                      style={{
                        color: `hsl(${CATEGORY_META[delta.category].hue} 70% 68%)`,
                      }}
                    >
                      {CATEGORY_META[delta.category].short}
                    </span>
                    <span className="text-muted">{delta.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
