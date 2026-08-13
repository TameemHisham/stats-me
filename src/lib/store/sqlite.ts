import "server-only";

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import type { EntryStore } from "./index";
import { CATEGORIES, type Category, type Delta, type Entry } from "../types";

const DB_PATH =
  process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "habits.db");

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (db) return db;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new Database(DB_PATH);

  // WAL lets reads proceed during writes; without it concurrent dev-server
  // requests can hit SQLITE_BUSY.
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS entries (
      id         TEXT PRIMARY KEY,
      date       TEXT NOT NULL,
      text       TEXT NOT NULL,
      comment    TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deltas (
      entry_id TEXT    NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
      category TEXT    NOT NULL,
      points   INTEGER NOT NULL,
      reason   TEXT    NOT NULL,
      -- Enforces one delta per category per entry at the storage layer, not
      -- just in application code.
      PRIMARY KEY (entry_id, category)
    );

    CREATE INDEX IF NOT EXISTS idx_entries_created_at ON entries(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_deltas_entry ON deltas(entry_id);
  `);

  return db;
}

type EntryRow = {
  id: string;
  date: string;
  text: string;
  comment: string;
  created_at: number;
};

type DeltaRow = {
  entry_id: string;
  category: string;
  points: number;
  reason: string;
};

export const sqliteStore: EntryStore = {
  async list(): Promise<Entry[]> {
    const conn = getDb();

    const entries = conn
      .prepare<[], EntryRow>(
        "SELECT id, date, text, comment, created_at FROM entries ORDER BY created_at DESC",
      )
      .all();

    if (entries.length === 0) return [];

    const deltaRows = conn
      .prepare<[], DeltaRow>(
        "SELECT entry_id, category, points, reason FROM deltas",
      )
      .all();

    const byEntry = new Map<string, Delta[]>();
    for (const row of deltaRows) {
      if (!CATEGORIES.includes(row.category as Category)) continue;
      const list = byEntry.get(row.entry_id) ?? [];
      list.push({
        category: row.category as Category,
        points: row.points,
        reason: row.reason,
      });
      byEntry.set(row.entry_id, list);
    }

    return entries.map((row) => ({
      id: row.id,
      date: row.date,
      text: row.text,
      comment: row.comment,
      createdAt: row.created_at,
      deltas: byEntry.get(row.id) ?? [],
    }));
  },

  async create(entry: Entry): Promise<Entry> {
    const conn = getDb();

    const insertEntry = conn.prepare(
      "INSERT INTO entries (id, date, text, comment, created_at) VALUES (?, ?, ?, ?, ?)",
    );
    const insertDelta = conn.prepare(
      "INSERT INTO deltas (entry_id, category, points, reason) VALUES (?, ?, ?, ?)",
    );

    // One transaction so an entry never lands without its deltas.
    conn.transaction(() => {
      insertEntry.run(
        entry.id,
        entry.date,
        entry.text,
        entry.comment,
        entry.createdAt,
      );
      for (const delta of entry.deltas) {
        insertDelta.run(entry.id, delta.category, delta.points, delta.reason);
      }
    })();

    return entry;
  },

  async remove(id: string): Promise<boolean> {
    // Deltas go with it via ON DELETE CASCADE (foreign_keys pragma is on).
    const result = getDb().prepare("DELETE FROM entries WHERE id = ?").run(id);
    return result.changes > 0;
  },
};
