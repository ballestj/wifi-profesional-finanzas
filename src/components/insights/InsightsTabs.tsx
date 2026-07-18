"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { Transaction, Client } from "@/lib/types";
import TrendsPanel from "./TrendsPanel";
import ReportBuilder from "./ReportBuilder";
import type { MapClient } from "./MapPanel";

const MapPanel = dynamic(() => import("./MapPanel"), {
  ssr: false,
  loading: () => <p className="text-muted" style={{ fontSize: 13 }}>Cargando mapa…</p>,
});

const TABS = [
  { key: "trends", label: "Tendencias" },
  { key: "map", label: "Mapa" },
  { key: "report", label: "Reporte" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function InsightsTabs({
  transactions,
  clientCreatedAt,
  equipmentTypes,
  mapClients,
  clientsWithRevenue,
}: {
  transactions: Transaction[];
  clientCreatedAt: string[];
  equipmentTypes: string[];
  mapClients: MapClient[];
  clientsWithRevenue: (Client & { revenue: number })[];
}) {
  const [tab, setTab] = useState<TabKey>("trends");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <div className="seg">
        {TABS.map((t) => (
          <label key={t.key} className="seg-opt">
            <input type="radio" name="insights-tab" checked={tab === t.key} onChange={() => setTab(t.key)} />
            {t.label}
          </label>
        ))}
      </div>

      {tab === "trends" && (
        <TrendsPanel transactions={transactions} clientCreatedAt={clientCreatedAt} equipmentTypes={equipmentTypes} />
      )}
      {tab === "map" && <MapPanel clients={mapClients} />}
      {tab === "report" && <ReportBuilder transactions={transactions} clients={clientsWithRevenue} />}
    </div>
  );
}
