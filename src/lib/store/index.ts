import "server-only";

import type { Entry } from "../types";
import { sqliteStore } from "./sqlite";

/**
 * Storage contract. Everything above this line is persistence-agnostic, so
 * moving off local SQLite (Turso/libSQL, Postgres, …) means writing one new
 * implementation and swapping the export below — no route or UI changes.
 */
export interface EntryStore {
  list(): Promise<Entry[]>;
  create(entry: Entry): Promise<Entry>;
  remove(id: string): Promise<boolean>;
}

export const store: EntryStore = sqliteStore;
