import { supabase } from "@/lib/supabase";
import type { Transaction, Visit } from "@/lib/types";
import DashboardGrid from "@/components/DashboardGrid";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [{ data: transactions }, { data: recentVisits }] = await Promise.all([
    supabase.from("transactions").select("*").returns<Transaction[]>(),
    supabase
      .from("visits")
      .select("*, clients(name)")
      .order("date", { ascending: false })
      .limit(4)
      .returns<(Visit & { clients: { name: string } | null })[]>(),
  ]);

  return <DashboardGrid transactions={transactions ?? []} recentVisits={recentVisits ?? []} />;
}
