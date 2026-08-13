import { Dashboard } from "@/components/Dashboard";
import { todayISO } from "@/lib/storage";
import { store } from "@/lib/store";

// Reads SQLite at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export default async function Home() {
  const entries = await store.list();

  // Resolved once here and threaded down. Computing "today" inside a client
  // component would run on the server during SSR and again in the browser,
  // and any disagreement between the two clocks is a hydration mismatch.
  return <Dashboard initialEntries={entries} todayIso={todayISO()} />;
}
