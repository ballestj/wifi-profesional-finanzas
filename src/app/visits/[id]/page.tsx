import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Client, Transaction, VisitItem } from "@/lib/types";
import { fmtMoney, fmtDateShort, paymentMethodLabel } from "@/lib/format";
import BackLink from "@/components/BackLink";

const ACTION_LABELS: Record<string, string> = {
  install: "Instalación",
  update: "Actualización",
  maintenance: "Mantenimiento",
  removal: "Remoción",
};

function visitType(items: VisitItem[]): string {
  if (items.some((i) => i.action_type === "install")) return "Instalación nueva";
  if (items.some((i) => i.action_type === "update")) return "Actualización";
  if (items.some((i) => i.action_type === "removal")) return "Remoción";
  if (items.some((i) => i.action_type === "maintenance")) return "Mantenimiento";
  return "Visita";
}

function itemSummary(item: VisitItem): string {
  const label = ACTION_LABELS[item.action_type] ?? item.action_type;
  if (item.action_type === "update") return `${label} — ${item.old_value ?? "?"} a ${item.new_value ?? "?"}`;
  if (item.action_type === "install") return `${label} — ${item.new_value ?? ""}`;
  return label;
}

export default async function VisitDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: visit } = await supabase
    .from("visits")
    .select("*, clients(*)")
    .eq("id", id)
    .single<{
      id: string;
      client_id: string;
      date: string;
      total_amount: number;
      notes: string | null;
      clients: Client;
    }>();

  if (!visit) notFound();

  const { data: items } = await supabase
    .from("visit_items")
    .select("*")
    .eq("visit_id", id)
    .returns<VisitItem[]>();

  const { data: transactions } = await supabase
    .from("transactions")
    .select("*")
    .eq("visit_id", id)
    .returns<Transaction[]>();

  const income = (transactions ?? []).find((tx) => tx.type === "income") ?? null;

  const summary = (items ?? []).length
    ? (items ?? []).map(itemSummary).join("; ")
    : visit.notes || "Visita sin cambios de equipo";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <BackLink />
      <div>
        <Link href={`/clients/${visit.client_id}`} style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>
          {visit.clients?.name}
        </Link>
        <div style={{ fontFamily: "var(--font-heading)", fontSize: 19, fontWeight: 500, color: "var(--color-text)", marginTop: 2 }}>
          {fmtDateShort(visit.date)}
        </div>
      </div>

      <div className="card elev-sm">
        <span className="card-kicker">{visitType(items ?? [])}</span>
        <p className="card-body">{summary}</p>
      </div>

      <div className="card elev-sm">
        <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--color-neutral-800)" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Monto pagado</span>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--color-success)" }}>{fmtMoney(visit.total_amount)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Método de pago</span>
          <span style={{ fontSize: 13, color: "var(--color-text)" }}>{paymentMethodLabel(income?.payment_method ?? null)}</span>
        </div>

        {income?.payment_method === "card" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Comisión tarjeta</span>
              <span style={{ fontSize: 13, color: "var(--color-accent-2-600)" }}>-{fmtMoney(income.card_fee)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Renta retenida (2%)</span>
              <span style={{ fontSize: 13, color: "var(--color-accent-2-600)" }}>-{fmtMoney(income.renta_withheld)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>IVA retenido (5.31%)</span>
              <span style={{ fontSize: 13, color: "var(--color-accent-2-600)" }}>-{fmtMoney(income.iva_withheld)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--color-neutral-800)", paddingTop: 4 }}>
              <span style={{ fontSize: 13, color: "var(--color-neutral-300)" }}>Neto recibido</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--color-success)" }}>{fmtMoney(income.net_received)}</span>
            </div>
          </div>
        )}
      </div>

      {(transactions ?? []).length > 0 && (
        <div className="card elev-sm">
          <span className="card-kicker">Movimientos</span>
          <div style={{ marginTop: 4 }}>
            {(transactions ?? []).map((tx) => (
              <div key={tx.id} className="list-row" style={{ cursor: "default" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <span className="wp-row-title" style={{ textTransform: "capitalize" }}>{tx.type === "income" ? "Ingreso" : "Gasto"}</span>
                  <span className="wp-row-sub">{tx.description ?? tx.category ?? "—"}</span>
                </div>
                <span className={tx.type === "income" ? "wp-income" : "wp-expense"} style={{ fontSize: 13, fontWeight: 600, flex: "none" }}>
                  {fmtMoney(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
