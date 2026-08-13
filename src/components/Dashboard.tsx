"use client";

import { useMemo, useState } from "react";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { EntryForm } from "@/components/EntryForm";
import { History } from "@/components/History";
import { PlayerCard } from "@/components/PlayerCard";
import { computeOvr, statsFromTotals, totalsFromEntries } from "@/lib/stats";
import type { Entry, Totals } from "@/lib/types";

export function Dashboard({
  initialEntries,
  todayIso,
}: {
  initialEntries: Entry[];
  todayIso: string;
}) {
  // Seeded from the server render, then kept in sync locally on each mutation —
  // no fetch-on-mount, so there is no empty flash before the first paint.
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastDeltas, setLastDeltas] = useState<Partial<Totals>>({});

  const totals = useMemo(() => totalsFromEntries(entries), [entries]);
  const stats = useMemo(() => statsFromTotals(totals), [totals]);
  const ovr = useMemo(() => computeOvr(stats), [stats]);
  const latestComment = entries[0]?.comment ?? null;

  async function handleSubmit(text: string, date: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, date }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error ?? "Scoring failed.");
        return;
      }

      const entry = payload.entry as Entry;
      setEntries((current) => [entry, ...current]);
      setLastDeltas(
        Object.fromEntries(entry.deltas.map((d) => [d.category, d.points])),
      );
    } catch {
      setError("Could not reach the scoring endpoint.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(id: string) {
    const previous = entries;
    setEntries((current) => current.filter((entry) => entry.id !== id));
    setLastDeltas({});

    const response = await fetch(`/api/entries/${id}`, { method: "DELETE" });
    if (!response.ok) {
      // Put it back rather than showing stats that disagree with the database.
      setEntries(previous);
      setError("Could not delete that entry.");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-8 sm:px-8 lg:min-h-0">
      <header className="mb-6 shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight">Stat Sheet</h1>
        <p className="mt-1 text-sm text-muted">
          Describe your day in plain language. Claude reads it and moves the six
          stats.
        </p>
      </header>

      {/* On large screens the page itself never scrolls — the two columns own
          their overflow, so the form and the rating card stay put. */}
      <div className="grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_450px]">
        <div className="flex flex-col gap-5 lg:min-h-0">
          <div className="shrink-0">
            <EntryForm
              onSubmit={handleSubmit}
              pending={pending}
              error={error}
              todayIso={todayIso}
            />
          </div>

          {latestComment && (
            <p
              key={entries[0]?.id}
              className="rise shrink-0 rounded-2xl border border-accent/30 bg-accent/5 px-5 py-4 text-sm leading-relaxed"
            >
              {latestComment}
            </p>
          )}

          <section className="flex flex-col lg:min-h-0 lg:flex-1">
            <h2 className="mb-2 shrink-0 text-sm font-medium text-muted">
              History
            </h2>
            <History entries={entries} onDelete={handleDelete} />
          </section>
        </div>

        <div className="scroll-visible space-y-6 pb-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <PlayerCard
            ovr={ovr}
            stats={stats}
            totals={totals}
            lastDeltas={lastDeltas}
            entryCount={entries.length}
          />

          {entries.length > 0 && (
            <ActivityHeatmap entries={entries} todayIso={todayIso} />
          )}
        </div>
      </div>
    </main>
  );
}
