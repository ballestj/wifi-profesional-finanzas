import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Equipment } from "@/lib/types";
import { fmtDateShort } from "@/lib/format";
import BackLink from "@/components/BackLink";

type ItemWithVisit = {
  action_type: string;
  new_value: string | null;
  visits: { date: string } | null;
};

export default async function EquipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: equipment } = await supabase
    .from("equipment")
    .select("*, clients(name)")
    .eq("id", id)
    .single<Equipment & { clients: { name: string } | null }>();

  if (!equipment) notFound();

  const { data: items } = await supabase
    .from("visit_items")
    .select("action_type, new_value, visits(date)")
    .eq("equipment_id", id)
    .in("action_type", ["install", "update"])
    .order("date", { foreignTable: "visits", ascending: true })
    .returns<ItemWithVisit[]>();

  const installItem = (items ?? []).find((i) => i.action_type === "install");
  const updateItems = (items ?? []).filter((i) => i.action_type === "update");

  const historyList: { model: string; from: string; to: string }[] = [];
  let prevModel = installItem?.new_value ?? equipment.model;
  let prevDate = installItem?.visits?.date ?? equipment.install_date;
  for (const u of updateItems) {
    const toDate = u.visits?.date ?? prevDate;
    historyList.push({ model: prevModel, from: prevDate, to: toDate });
    prevModel = u.new_value ?? prevModel;
    prevDate = toDate;
  }
  const displayHistory = historyList.slice().reverse();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <BackLink />
      <div>
        <div style={{ fontFamily: "var(--font-heading)", fontSize: 19, fontWeight: 500, color: "var(--color-text)", textTransform: "capitalize" }}>
          {equipment.type}
        </div>
        <div style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>{equipment.clients?.name}</div>
      </div>

      <div className="card elev-sm">
        <span className="card-kicker">Modelo actual</span>
        <div className="stat-value" style={{ fontSize: 20 }}>{equipment.model}</div>
        <div className="stat-subtitle">Instalado {fmtDateShort(equipment.install_date)}</div>
      </div>

      {displayHistory.length > 0 && (
        <div className="card elev-sm">
          <span className="card-kicker">Modelos anteriores</span>
          <div style={{ marginTop: 4 }}>
            {displayHistory.map((h, i) => (
              <div key={i} className="list-row" style={{ cursor: "default" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span className="wp-row-title">{h.model}</span>
                  <span className="wp-row-meta">{fmtDateShort(h.from)} — {fmtDateShort(h.to)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
