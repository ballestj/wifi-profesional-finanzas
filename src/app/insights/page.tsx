import { supabase } from "@/lib/supabase";
import type { Client, Equipment, Transaction } from "@/lib/types";
import InsightsTabs from "@/components/insights/InsightsTabs";
import type { MapClient } from "@/components/insights/MapPanel";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const [{ data: transactions }, { data: clients }, { data: equipment }] = await Promise.all([
    supabase.from("transactions").select("*").returns<Transaction[]>(),
    supabase.from("clients").select("*").returns<Client[]>(),
    supabase.from("equipment").select("type").returns<{ type: string }[]>(),
  ]);

  const revenueByClient = new Map<string, number>();
  for (const tx of transactions ?? []) {
    if (tx.type === "income" && tx.client_id) {
      revenueByClient.set(tx.client_id, (revenueByClient.get(tx.client_id) ?? 0) + Number(tx.amount));
    }
  }

  const clientsWithRevenue = (clients ?? []).map((c) => ({ ...c, revenue: revenueByClient.get(c.id) ?? 0 }));

  const mapClients: MapClient[] = clientsWithRevenue.map((c) => ({
    id: c.id,
    name: c.name,
    address: c.address,
    lat: c.lat,
    lng: c.lng,
    revenue: c.revenue,
  }));

  return (
    <InsightsTabs
      transactions={transactions ?? []}
      clientCreatedAt={(clients ?? []).map((c) => c.created_at)}
      equipmentTypes={(equipment ?? []).map((e) => e.type)}
      mapClients={mapClients}
      clientsWithRevenue={clientsWithRevenue}
    />
  );
}
