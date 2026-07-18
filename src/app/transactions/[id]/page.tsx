import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Client } from "@/lib/types";
import { fmtMoney, fmtDateShort } from "@/lib/format";
import BackLink from "@/components/BackLink";

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: tx } = await supabase
    .from("transactions")
    .select("*, clients(*)")
    .eq("id", id)
    .single<{
      id: string;
      type: "income" | "expense";
      amount: number;
      date: string;
      client_id: string | null;
      visit_id: string | null;
      category: string | null;
      description: string | null;
      invoiced: boolean;
      invoice_amount: number | null;
      clients: Client | null;
    }>();

  if (!tx) notFound();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <BackLink />
      <div style={{ fontFamily: "var(--font-heading)", fontSize: 19, fontWeight: 500, textTransform: "capitalize" }}>
        {tx.type === "income" ? "Ingreso" : "Gasto"} — {fmtDateShort(tx.date)}
      </div>
      <div className="card elev-sm" style={{ padding: "var(--space-4)" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Monto</span>
          <span className={tx.type === "income" ? "wp-income" : "wp-expense"}>{fmtMoney(tx.amount)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Categoría</span>
          <span>{tx.category ?? "—"}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Descripción</span>
          <span>{tx.description ?? "—"}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Cliente</span>
          <span>
            {tx.clients ? (
              <Link href={`/clients/${tx.client_id}`}>{tx.clients.name}</Link>
            ) : (
              "Independiente"
            )}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Visita</span>
          <span>
            {tx.visit_id ? <Link href={`/visits/${tx.visit_id}`}>Ver visita</Link> : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}
