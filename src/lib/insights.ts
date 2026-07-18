import type { Transaction } from "@/lib/types";

export type MonthPoint = { month: string; label: string; income: number; expense: number; profit: number };
export type CategoryPoint = { category: string; amount: number };

const MONTHS_ES_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function monthKey(dateIso: string): string {
  return dateIso.slice(0, 7);
}

export function monthLabelShort(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return `${MONTHS_ES_SHORT[month - 1]} ${String(year).slice(2)}`;
}

export function rangeStartDate(preset: "3m" | "6m" | "12m" | "all"): string | null {
  if (preset === "all") return null;
  const months = preset === "3m" ? 3 : preset === "6m" ? 6 : 12;
  const d = new Date();
  d.setMonth(d.getMonth() - (months - 1));
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}

export function monthlySeries(transactions: Transaction[]): MonthPoint[] {
  const byMonth = new Map<string, { income: number; expense: number }>();
  for (const tx of transactions) {
    const key = monthKey(tx.date);
    const entry = byMonth.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === "income") entry.income += Number(tx.amount);
    else entry.expense += Number(tx.amount);
    byMonth.set(key, entry);
  }
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({ month: key, label: monthLabelShort(key), income: v.income, expense: v.expense, profit: v.income - v.expense }));
}

export function categoryBreakdown(transactions: Transaction[], type: "income" | "expense"): CategoryPoint[] {
  const byCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== type) continue;
    const cat = tx.category ?? "otro";
    byCategory.set(cat, (byCategory.get(cat) ?? 0) + Number(tx.amount));
  }
  return Array.from(byCategory.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function clientGrowthSeries(createdAtDates: string[]): MonthPoint[] {
  const byMonth = new Map<string, number>();
  for (const iso of createdAtDates) {
    const key = iso.slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
  }
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => ({ month: key, label: monthLabelShort(key), income: count, expense: 0, profit: count }));
}

export function equipmentTypeBreakdown(types: string[]): CategoryPoint[] {
  const byType = new Map<string, number>();
  for (const t of types) {
    byType.set(t, (byType.get(t) ?? 0) + 1);
  }
  return Array.from(byType.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export type DayPoint = { date: string; label: string; income: number };

export function dailyIncomeSeries(transactions: Transaction[], days: number): DayPoint[] {
  const byDay = new Map<string, number>();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  const startIso = start.toISOString().slice(0, 10);

  for (const tx of transactions) {
    if (tx.type !== "income" || tx.date < startIso) continue;
    byDay.set(tx.date, (byDay.get(tx.date) ?? 0) + Number(tx.amount));
  }

  const points: DayPoint[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    points.push({ date: iso, label: `${d.getDate()} ${MONTHS_ES_SHORT[d.getMonth()]}`, income: byDay.get(iso) ?? 0 });
  }
  return points;
}

export function invoicedBreakdown(transactions: Transaction[]): { invoiced: number; notInvoiced: number; total: number } {
  let invoiced = 0;
  let notInvoiced = 0;
  for (const tx of transactions) {
    if (tx.type !== "income") continue;
    if (tx.invoiced) invoiced += Number(tx.invoice_amount ?? tx.amount);
    else notInvoiced += Number(tx.amount);
  }
  return { invoiced, notInvoiced, total: invoiced + notInvoiced };
}
