import { Dashboard } from "@/components/Dashboard";
import { store } from "@/lib/store";

// Reads SQLite at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export default async function Home() {
  const entries = await store.list();
  return <Dashboard initialEntries={entries} />;
}
