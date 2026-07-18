import Link from "next/link";
import { notFound } from "next/navigation";
import { Router, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Client, Equipment, Visit } from "@/lib/types";
import { fmtMoney, fmtDateShort } from "@/lib/format";

export default async function ClientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single<Client>();

  if (!client) notFound();

  const { data: equipment } = await supabase
    .from("equipment")
    .select("*")
    .eq("client_id", id)
    .eq("status", "active")
    .order("install_date")
    .returns<Equipment[]>();

  const { data: visits } = await supabase
    .from("visits")
    .select("*")
    .eq("client_id", id)
    .order("date", { ascending: false })
    .returns<Visit[]>();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
      <div className="card elev-sm">
        <div style={{ fontFamily: "var(--font-heading)", fontSize: 18, fontWeight: 600, color: "var(--color-text)" }}>
          {client.name}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            marginTop: 4,
            fontSize: 13,
            color: "var(--color-neutral-400)",
          }}
        >
          <span>{client.address || "Sin dirección"}</span>
          <span>{client.phone || "Sin teléfono"}</span>
          {client.email && <span>{client.email}</span>}
        </div>
        <Link
          href={`/visit?client=${client.id}`}
          className="btn btn-primary"
          style={{ marginTop: "var(--space-4)", width: "fit-content" }}
        >
          Registrar visita
        </Link>
      </div>

      <div className="card elev-sm">
        <span className="card-kicker">Equipo instalado</span>
        <div style={{ marginTop: 4 }}>
          {(equipment ?? []).map((eq) => (
            <Link key={eq.id} href={`/equipment/${eq.id}`} className="list-row">
              <span className="wp-avatar">
                <Router size={16} />
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, flex: 1 }}>
                <span className="wp-row-title" style={{ textTransform: "capitalize" }}>{eq.type}</span>
                <span style={{ fontSize: 12, color: "var(--color-neutral-400)" }}>{eq.model}</span>
                <span className="wp-row-meta">Instalado {fmtDateShort(eq.install_date)}</span>
              </div>
              <span style={{ flex: "none", color: "var(--color-neutral-600)" }}>
                <ChevronRight size={16} />
              </span>
            </Link>
          ))}
          {(equipment ?? []).length === 0 && (
            <p className="text-muted" style={{ fontSize: 13 }}>Sin equipo activo.</p>
          )}
        </div>
      </div>

      <div className="card elev-sm">
        <span className="card-kicker">Historial de visitas</span>
        <div style={{ marginTop: 4 }}>
          {(visits ?? []).map((visit) => (
            <Link key={visit.id} href={`/visits/${visit.id}`} className="list-row">
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span className="wp-row-meta" style={{ fontSize: 12 }}>
                  {fmtDateShort(visit.date)}
                </span>
                <span className="wp-row-title">{visit.notes || "Visita"}</span>
              </div>
              <span className="wp-row-amount">{fmtMoney(visit.total_amount)}</span>
            </Link>
          ))}
          {(visits ?? []).length === 0 && (
            <p className="text-muted" style={{ fontSize: 13 }}>No hay visitas todavía.</p>
          )}
        </div>
      </div>
    </div>
  );
}
