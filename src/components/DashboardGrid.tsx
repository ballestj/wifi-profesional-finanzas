"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import type { Transaction, Visit } from "@/lib/types";
import {
  monthlySeries, categoryBreakdown, dailyIncomeSeries, invoicedBreakdown,
} from "@/lib/insights";
import { fmtMoney, fmtDateShort } from "@/lib/format";
import { ChevronDown } from "lucide-react";
import AddExpenseDialog from "@/components/AddExpenseDialog";

const DONUT_COLORS = ["var(--color-accent-500)", "var(--color-accent-2-500)", "var(--color-neutral-600)"];

function tooltipStyle() {
  return {
    background: "var(--color-surface)",
    border: "1px solid var(--color-divider)",
    borderRadius: 8,
    fontSize: 12,
    color: "var(--color-text)",
  };
}

function FilterLabel({ label }: { label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 12, color: "var(--color-neutral-500)" }}>
      {label}
      <ChevronDown size={13} />
    </span>
  );
}

function ProgressBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--color-neutral-400)" }}>
        <span>{label}</span>
        <span style={{ fontWeight: 600, color: "var(--color-text)" }}>{fmtMoney(value)}</span>
      </div>
      <div style={{ height: 6, borderRadius: 4, background: "var(--color-neutral-800)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4 }} />
      </div>
    </div>
  );
}

export default function DashboardGrid({
  transactions,
  recentVisits,
}: {
  transactions: Transaction[];
  recentVisits: (Visit & { clients: { name: string } | null })[];
}) {
  const [trendRange, setTrendRange] = useState<"30d" | "6m">("30d");

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 10);
  const thisMonth = useMemo(
    () => transactions.filter((t) => t.date >= monthStart && t.date < monthEnd),
    [transactions, monthStart, monthEnd]
  );

  const monthly = useMemo(() => monthlySeries(transactions).slice(-4), [transactions]);
  const expenseCats = useMemo(() => categoryBreakdown(thisMonth, "expense").slice(0, 3), [thisMonth]);

  const monthIncome = thisMonth.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpense = thisMonth.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const netProfit = monthIncome - monthExpense;

  const invoiced = useMemo(() => invoicedBreakdown(thisMonth), [thisMonth]);

  const dailyTrend = useMemo(() => dailyIncomeSeries(transactions, 30), [transactions]);
  const monthlyTrend = useMemo(
    () => monthlySeries(transactions).slice(-6).map((m) => ({ date: m.month, label: m.label, income: m.income })),
    [transactions]
  );
  const trendData = trendRange === "30d" ? dailyTrend : monthlyTrend;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <AddExpenseDialog />
      </div>
      <div className="grid grid-3">
      {/* Ingresos vs gastos */}
      <div className="card elev-sm stat-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="card-kicker">Ingresos vs gastos</span>
          <FilterLabel label="Últimos 4 meses" />
        </div>
        <div style={{ height: 160, marginTop: 8 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly}>
              <CartesianGrid stroke="var(--color-neutral-800)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--color-neutral-500)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={tooltipStyle()} formatter={(v) => fmtMoney(Number(v))} />
              <Bar dataKey="income" name="Ingresos" fill="var(--color-accent-500)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expense" name="Gastos" fill="var(--color-accent-2-500)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gastos por categoría */}
      <div className="card elev-sm stat-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="card-kicker">Gastos por categoría</span>
          <FilterLabel label="Este mes" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8, flex: 1 }}>
          <div style={{ width: 100, height: 100, flex: "none" }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseCats} dataKey="amount" nameKey="category" innerRadius={28} outerRadius={46} strokeWidth={0}>
                  {expenseCats.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0 }}>
            {expenseCats.map((c, i) => (
              <div key={c.category} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: DONUT_COLORS[i % DONUT_COLORS.length], flex: "none" }} />
                <span style={{ color: "var(--color-neutral-400)", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.category}</span>
                <span style={{ fontWeight: 600, color: "var(--color-text)" }}>{fmtMoney(c.amount)}</span>
              </div>
            ))}
            {expenseCats.length === 0 && <span style={{ fontSize: 12, color: "var(--color-neutral-500)" }}>Sin gastos este mes.</span>}
          </div>
        </div>
      </div>

      {/* Ganancia neta */}
      <div className="card elev-sm stat-card">
        <span className="card-kicker">Ganancia neta</span>
        <div className="stat-value">{fmtMoney(netProfit)}</div>
        <div className="stat-subtitle">Este mes</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
          <ProgressBar label="Ingresos" value={monthIncome} max={Math.max(monthIncome, monthExpense, 1)} color="var(--color-accent-500)" />
          <ProgressBar label="Gastos" value={monthExpense} max={Math.max(monthIncome, monthExpense, 1)} color="var(--color-accent-2-500)" />
        </div>
      </div>

      {/* Facturación */}
      <div className="card elev-sm stat-card">
        <span className="card-kicker">Facturación</span>
        <div className="stat-value">{fmtMoney(invoiced.invoiced)}</div>
        <div className="stat-subtitle">Facturado este mes</div>
        <div style={{ marginTop: 12 }}>
          <div style={{ height: 10, borderRadius: 5, background: "var(--color-neutral-800)", overflow: "hidden", display: "flex" }}>
            <div
              style={{
                width: invoiced.total > 0 ? `${(invoiced.invoiced / invoiced.total) * 100}%` : "0%",
                background: "var(--color-accent-500)",
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 12 }}>
            <span style={{ color: "var(--color-neutral-400)" }}>
              <span style={{ color: "var(--color-accent-600)", fontWeight: 600 }}>●</span> Facturado {fmtMoney(invoiced.invoiced)}
            </span>
            <span style={{ color: "var(--color-neutral-400)" }}>
              <span style={{ color: "var(--color-neutral-600)", fontWeight: 600 }}>●</span> Sin facturar {fmtMoney(invoiced.notInvoiced)}
            </span>
          </div>
        </div>
      </div>

      {/* Ingresos (tendencia) */}
      <div className="card elev-sm stat-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="card-kicker">Ingresos</span>
          <div className="seg" style={{ transform: "scale(0.85)", transformOrigin: "right" }}>
            <label className="seg-opt">
              <input type="radio" checked={trendRange === "30d"} onChange={() => setTrendRange("30d")} />
              30 días
            </label>
            <label className="seg-opt">
              <input type="radio" checked={trendRange === "6m"} onChange={() => setTrendRange("6m")} />
              6 meses
            </label>
          </div>
        </div>
        <div style={{ height: 160, marginTop: 8 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <CartesianGrid stroke="var(--color-neutral-800)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--color-neutral-500)" fontSize={10} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis hide />
              <Tooltip contentStyle={tooltipStyle()} formatter={(v) => fmtMoney(Number(v))} />
              <Line type="monotone" dataKey="income" stroke="var(--color-accent-500)" strokeWidth={2} dot={{ r: 2.5, fill: "var(--color-accent-500)" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Visitas recientes */}
      <div className="card elev-sm stat-card">
        <span className="card-kicker">Visitas recientes</span>
        <div style={{ marginTop: 8 }}>
          {recentVisits.slice(0, 4).map((visit) => (
            <Link key={visit.id} href={`/visits/${visit.id}`} className="list-row">
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span className="wp-row-title">{visit.clients?.name ?? "—"}</span>
                <span className="wp-row-sub">{fmtDateShort(visit.date)}</span>
              </div>
              <span className="wp-row-amount">{fmtMoney(visit.total_amount)}</span>
            </Link>
          ))}
          {recentVisits.length === 0 && (
            <p className="text-muted" style={{ fontSize: 13 }}>No hay visitas todavía.</p>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
