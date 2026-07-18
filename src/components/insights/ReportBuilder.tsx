"use client";

import { useMemo, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import type { Transaction, Client } from "@/lib/types";
import { monthlySeries, categoryBreakdown, rangeStartDate } from "@/lib/insights";
import { fmtMoney } from "@/lib/format";
import ReportDocument from "./ReportDocument";

const RANGE_OPTIONS: { value: "3m" | "6m" | "12m" | "all"; label: string }[] = [
  { value: "3m", label: "Últimos 3 meses" },
  { value: "6m", label: "Últimos 6 meses" },
  { value: "12m", label: "Último año" },
  { value: "all", label: "Todo el historial" },
];

export default function ReportBuilder({
  transactions,
  clients,
}: {
  transactions: Transaction[];
  clients: (Client & { revenue: number })[];
}) {
  const [range, setRange] = useState<"3m" | "6m" | "12m" | "all">("12m");
  const [metrics, setMetrics] = useState({
    monthly: true,
    expenseCategories: true,
    clients: true,
  });
  const [generating, setGenerating] = useState(false);

  const filtered = useMemo(() => {
    const start = rangeStartDate(range);
    return start ? transactions.filter((t) => t.date >= start) : transactions;
  }, [transactions, range]);

  const summary = useMemo(() => {
    const income = filtered.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
    const expense = filtered.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
    return { income, expense, profit: income - expense };
  }, [filtered]);

  function toggle(key: keyof typeof metrics) {
    setMetrics((m) => ({ ...m, [key]: !m[key] }));
  }

  async function generate() {
    setGenerating(true);
    try {
      const monthly = monthlySeries(filtered);
      const expenseCategories = categoryBreakdown(filtered, "expense");
      const topClients = clients
        .slice()
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10)
        .map((c) => ({ name: c.name, revenue: c.revenue }));

      const rangeLabel = RANGE_OPTIONS.find((o) => o.value === range)?.label ?? "";

      const blob = await pdf(
        <ReportDocument
          businessName="WiFi Profesional"
          rangeLabel={rangeLabel}
          summary={summary}
          monthly={monthly}
          expenseCategories={expenseCategories}
          includeMonthly={metrics.monthly}
          includeExpenseCategories={metrics.expenseCategories}
          includeClients={metrics.clients}
          clientCount={clients.length}
          topClients={topClients}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reporte-wifi-profesional-${new Date().toISOString().slice(0, 10)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="card elev-sm" style={{ padding: "var(--space-4)", display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <div className="card-kicker">Constructor de reporte</div>

      <div className="grid grid-2">
        <div className="card elev-sm stat-card">
          <div className="stat-label">Ingresos</div>
          <div className="stat-value" style={{ color: "var(--color-success)", fontSize: 18 }}>{fmtMoney(summary.income)}</div>
        </div>
        <div className="card elev-sm stat-card">
          <div className="stat-label">Ganancia neta</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{fmtMoney(summary.profit)}</div>
        </div>
      </div>

      <div className="field" style={{ margin: 0 }}>
        <label>Rango de fechas</label>
        <select className="input" value={range} onChange={(e) => setRange(e.target.value as typeof range)}>
          {RANGE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="field" style={{ margin: 0 }}>
        <label>Métricas a incluir</label>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label className="radio">
            <input type="checkbox" checked={metrics.monthly} onChange={() => toggle("monthly")} style={{ position: "static", opacity: 1, width: "auto", height: "auto" }} />
            Ingresos, gastos y ganancia neta por mes
          </label>
          <label className="radio">
            <input type="checkbox" checked={metrics.expenseCategories} onChange={() => toggle("expenseCategories")} style={{ position: "static", opacity: 1, width: "auto", height: "auto" }} />
            Gastos por categoría
          </label>
          <label className="radio">
            <input type="checkbox" checked={metrics.clients} onChange={() => toggle("clients")} style={{ position: "static", opacity: 1, width: "auto", height: "auto" }} />
            Clientes y su ingreso histórico
          </label>
        </div>
      </div>

      <button type="button" className="btn btn-primary" disabled={generating} onClick={generate}>
        {generating ? "Generando…" : "Descargar reporte (PDF)"}
      </button>
    </div>
  );
}
