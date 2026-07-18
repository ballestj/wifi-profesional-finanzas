"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from "recharts";
import type { Transaction } from "@/lib/types";
import {
  monthlySeries, categoryBreakdown, clientGrowthSeries, equipmentTypeBreakdown, rangeStartDate,
} from "@/lib/insights";
import { fmtMoney } from "@/lib/format";

const PALETTE = [
  "var(--color-accent-500)", "var(--color-accent-2-500)", "var(--color-neutral-600)",
  "var(--color-neutral-700)", "var(--color-neutral-400)", "var(--color-accent-300)", "var(--color-accent-2-300)",
];

const RANGE_OPTIONS: { value: "3m" | "6m" | "12m" | "all"; label: string }[] = [
  { value: "3m", label: "Últimos 3 meses" },
  { value: "6m", label: "Últimos 6 meses" },
  { value: "12m", label: "Último año" },
  { value: "all", label: "Todo el historial" },
];

function tooltipStyle() {
  return {
    background: "var(--color-surface)",
    border: "1px solid var(--color-divider)",
    borderRadius: 8,
    fontSize: 12,
    color: "var(--color-text)",
  };
}

export default function TrendsPanel({
  transactions,
  clientCreatedAt,
  equipmentTypes,
}: {
  transactions: Transaction[];
  clientCreatedAt: string[];
  equipmentTypes: string[];
}) {
  const [range, setRange] = useState<"3m" | "6m" | "12m" | "all">("12m");

  const filtered = useMemo(() => {
    const start = rangeStartDate(range);
    return start ? transactions.filter((t) => t.date >= start) : transactions;
  }, [transactions, range]);

  const series = useMemo(() => monthlySeries(filtered), [filtered]);
  const incomeCats = useMemo(() => categoryBreakdown(filtered, "income"), [filtered]);
  const expenseCats = useMemo(() => categoryBreakdown(filtered, "expense"), [filtered]);
  const growth = useMemo(() => clientGrowthSeries(clientCreatedAt), [clientCreatedAt]);
  const equipTypes = useMemo(() => equipmentTypeBreakdown(equipmentTypes), [equipmentTypes]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <select className="input" style={{ width: "auto" }} value={range} onChange={(e) => setRange(e.target.value as typeof range)}>
          {RANGE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="card elev-sm" style={{ padding: "var(--space-4)" }}>
        <div className="card-kicker">Ingresos, gastos y ganancia neta por mes</div>
        <div style={{ height: 280, marginTop: "var(--space-3)" }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid stroke="var(--color-neutral-800)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--color-neutral-500)" fontSize={12} />
              <YAxis stroke="var(--color-neutral-500)" fontSize={12} tickFormatter={(v) => fmtMoney(v)} width={70} />
              <Tooltip contentStyle={tooltipStyle()} formatter={(v) => fmtMoney(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="income" name="Ingresos" stroke="var(--color-success)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="expense" name="Gastos" stroke="var(--color-danger)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="profit" name="Ganancia neta" stroke="var(--color-accent)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card elev-sm" style={{ padding: "var(--space-4)" }}>
          <div className="card-kicker">Ingresos por categoría</div>
          <div style={{ height: 220, marginTop: "var(--space-3)" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeCats} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid stroke="var(--color-neutral-800)" horizontal={false} />
                <XAxis type="number" stroke="var(--color-neutral-500)" fontSize={11} tickFormatter={(v) => fmtMoney(v)} />
                <YAxis type="category" dataKey="category" stroke="var(--color-neutral-500)" fontSize={12} width={90} />
                <Tooltip contentStyle={tooltipStyle()} formatter={(v) => fmtMoney(Number(v))} />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {incomeCats.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card elev-sm" style={{ padding: "var(--space-4)" }}>
          <div className="card-kicker">Gastos por categoría</div>
          <div style={{ height: 220, marginTop: "var(--space-3)" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseCats} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid stroke="var(--color-neutral-800)" horizontal={false} />
                <XAxis type="number" stroke="var(--color-neutral-500)" fontSize={11} tickFormatter={(v) => fmtMoney(v)} />
                <YAxis type="category" dataKey="category" stroke="var(--color-neutral-500)" fontSize={12} width={90} />
                <Tooltip contentStyle={tooltipStyle()} formatter={(v) => fmtMoney(Number(v))} />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {expenseCats.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card elev-sm" style={{ padding: "var(--space-4)" }}>
          <div className="card-kicker">Clientes nuevos por mes</div>
          <div style={{ height: 220, marginTop: "var(--space-3)" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growth}>
                <CartesianGrid stroke="var(--color-neutral-800)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--color-neutral-500)" fontSize={12} />
                <YAxis stroke="var(--color-neutral-500)" fontSize={12} allowDecimals={false} width={30} />
                <Tooltip contentStyle={tooltipStyle()} />
                <Bar dataKey="income" name="Clientes nuevos" fill="var(--color-accent-500)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card elev-sm" style={{ padding: "var(--space-4)" }}>
          <div className="card-kicker">Tipos de equipo instalado</div>
          <div style={{ height: 220, marginTop: "var(--space-3)" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={equipTypes} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid stroke="var(--color-neutral-800)" horizontal={false} />
                <XAxis type="number" stroke="var(--color-neutral-500)" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="category" stroke="var(--color-neutral-500)" fontSize={12} width={90} />
                <Tooltip contentStyle={tooltipStyle()} />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {equipTypes.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
