"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { EntryForm } from "@/components/EntryForm";
import { History } from "@/components/History";
import { PlayerCard } from "@/components/PlayerCard";
import { computeOvr, statsFromTotals, totalsFromEntries } from "@/lib/stats";
import type { Entry, Totals } from "@/lib/types";

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastDeltas, setLastDeltas] = useState<Partial<Totals>>({});

  const loadEntries = useCallback(async () => {
    try {
      const response = await fetch("/api/entries");
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error ?? "Could not load entries.");
        return;
      }
      setEntries(payload.entries ?? []);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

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
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Stat Sheet</h1>
        <p className="mt-1 text-sm text-muted">
          Describe your day in plain language. Claude reads it and moves the six
          stats.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-6">
          <EntryForm onSubmit={handleSubmit} pending={pending} error={error} />

          {latestComment && (
            <p
              key={entries[0]?.id}
              className="rise rounded-2xl border border-accent/30 bg-accent/5 px-5 py-4 text-sm leading-relaxed"
            >
              {latestComment}
            </p>
          )}

          {!loading && entries.length > 0 && (
            <ActivityHeatmap entries={entries} />
          )}

          <section>
            <h2 className="mb-3 text-sm font-medium text-muted">History</h2>
            {loading ? (
              <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
                Loading…
              </p>
            ) : (
              <History entries={entries} onDelete={handleDelete} />
            )}
          </section>
        </div>

        <div className="lg:sticky lg:top-10">
          <PlayerCard
            ovr={ovr}
            stats={stats}
            totals={totals}
            lastDeltas={lastDeltas}
            entryCount={entries.length}
          />
        </div>
      </div>
    </main>
  );
}
