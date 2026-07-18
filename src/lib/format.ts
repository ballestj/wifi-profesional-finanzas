const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTHS_LONG_ES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export function fmtMoney(n: number | null | undefined): string {
  return "₡" + Math.round(n ?? 0).toLocaleString("es-CR");
}

export function fmtDateShort(iso: string): string {
  const d = new Date(iso + "T12:00:00");
  return d.getDate() + " " + MONTHS_ES[d.getMonth()] + " " + d.getFullYear();
}

export function monthLabel(date: Date): string {
  const label = MONTHS_LONG_ES[date.getMonth()];
  return label.charAt(0).toUpperCase() + label.slice(1) + " " + date.getFullYear();
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  sinpe: "SINPE Móvil",
  transfer: "Transferencia",
  card: "Tarjeta",
  none: "No especificado",
};

export function paymentMethodLabel(method: string | null): string {
  if (!method) return "No especificado";
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export const PAYMENT_METHODS = [
  { value: "cash", label: "Efectivo" },
  { value: "sinpe", label: "SINPE Móvil" },
  { value: "transfer", label: "Transferencia" },
  { value: "card", label: "Tarjeta" },
];

// Credomatic card commission was 4.5% before Nov 2020, 2.5% after. These are
// editable suggestions pre-filled in the confirm-visit form, not hardcoded charges.
export const DEFAULT_CARD_FEE_PCT = 2.5;
export const DEFAULT_RENTA_WITHHOLDING_PCT = 2;
export const DEFAULT_IVA_WITHHOLDING_PCT = 5.31;
