"use client";

import { useState } from "react";

type Props = {
  onSubmit: (text: string, date: string) => Promise<void>;
  pending: boolean;
  error: string | null;
  /** Resolved on the server so SSR and hydration agree on "today". */
  todayIso: string;
};

export function EntryForm({ onSubmit, pending, error, todayIso }: Props) {
  const [text, setText] = useState("");
  const [date, setDate] = useState(todayIso);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const before = trimmed;
    await onSubmit(trimmed, date);
    // Only clear if the text wasn't changed while the request was in flight.
    setText((current) => (current.trim() === before ? "" : current));
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-surface/80 p-5 backdrop-blur"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="entry" className="text-sm font-medium">
          How did today go?
        </label>
        <input
          type="date"
          aria-label="Entry date"
          value={date}
          max={todayIso}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-border bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-foreground outline-none focus:border-accent"
        />
      </div>

      <textarea
        id="entry"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.currentTarget.form?.requestSubmit();
          }
        }}
        rows={5}
        maxLength={8000}
        disabled={pending}
        placeholder="Ran 5k this morning, then three solid hours on the side project. Skipped reading — deliberately took the evening off."
        className="mt-3 w-full resize-y rounded-xl border border-border bg-surface-2 p-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted/60 outline-none focus:border-accent disabled:opacity-60"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-muted">
          Rest counts as rest. Only admitted self-sabotage scores negative.
        </p>
        <button
          type="submit"
          disabled={pending || text.trim().length === 0}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Scoring…" : "Log day"}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-negative/40 bg-negative/10 px-3 py-2 text-sm text-negative"
        >
          {error}
        </p>
      )}
    </form>
  );
}
