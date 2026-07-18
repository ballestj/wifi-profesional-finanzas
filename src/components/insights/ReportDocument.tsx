import { Document, Page, View, Text, StyleSheet, Svg, Rect } from "@react-pdf/renderer";
import { fmtMoney } from "@/lib/format";
import type { MonthPoint, CategoryPoint } from "@/lib/insights";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#1C1C1C" },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 2 },
  subtitle: { fontSize: 10, color: "#8A8A88", marginBottom: 24 },
  sectionTitle: { fontSize: 12, fontWeight: 700, marginBottom: 8, marginTop: 20, color: "#0E7C7B" },
  statRow: { flexDirection: "row", gap: 16, marginBottom: 4 },
  statBlock: { flex: 1, borderWidth: 1, borderColor: "#E5E5E3", borderRadius: 4, padding: 10 },
  statLabel: { fontSize: 8, color: "#8A8A88", textTransform: "uppercase", letterSpacing: 1 },
  statValue: { fontSize: 16, fontWeight: 700, marginTop: 4 },
  table: { borderWidth: 1, borderColor: "#E5E5E3", borderRadius: 4 },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#E5E5E3" },
  trLast: { flexDirection: "row" },
  th: { flex: 1, padding: 6, fontSize: 8, fontWeight: 700, color: "#8A8A88", textTransform: "uppercase" },
  td: { flex: 1, padding: 6, fontSize: 9 },
  barRow: { flexDirection: "row", alignItems: "center", marginBottom: 6, gap: 6 },
  barLabel: { width: 100, fontSize: 8 },
  barValue: { width: 70, fontSize: 8, textAlign: "right" },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 8, color: "#9A9A9A", textAlign: "center" },
});

const BAR_MAX_WIDTH = 260;

function BarChartSection({ title, data }: { title: string; data: CategoryPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.amount));
  return (
    <View>
      <Text style={styles.sectionTitle}>{title}</Text>
      {data.map((d) => (
        <View key={d.category} style={styles.barRow}>
          <Text style={styles.barLabel}>{d.category}</Text>
          <Svg width={BAR_MAX_WIDTH} height={10}>
            <Rect x={0} y={0} width={Math.max(2, (d.amount / max) * BAR_MAX_WIDTH)} height={10} fill="#0E7C7B" rx={2} />
          </Svg>
          <Text style={styles.barValue}>{fmtMoney(d.amount)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ReportDocument({
  businessName,
  rangeLabel,
  summary,
  monthly,
  expenseCategories,
  includeMonthly,
  includeExpenseCategories,
  includeClients,
  clientCount,
  topClients,
}: {
  businessName: string;
  rangeLabel: string;
  summary: { income: number; expense: number; profit: number };
  monthly: MonthPoint[];
  expenseCategories: CategoryPoint[];
  includeMonthly: boolean;
  includeExpenseCategories: boolean;
  includeClients: boolean;
  clientCount: number;
  topClients: { name: string; revenue: number }[];
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{businessName} — Reporte financiero</Text>
        <Text style={styles.subtitle}>
          {rangeLabel} · Generado el {new Date().toLocaleDateString("es-CR")}
        </Text>

        <View style={styles.statRow}>
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Ingresos</Text>
            <Text style={styles.statValue}>{fmtMoney(summary.income)}</Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Gastos</Text>
            <Text style={styles.statValue}>{fmtMoney(summary.expense)}</Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Ganancia neta</Text>
            <Text style={styles.statValue}>{fmtMoney(summary.profit)}</Text>
          </View>
        </View>

        {includeMonthly && (
          <View>
            <Text style={styles.sectionTitle}>Ingresos, gastos y ganancia por mes</Text>
            <View style={styles.table}>
              <View style={styles.tr}>
                <Text style={styles.th}>Mes</Text>
                <Text style={styles.th}>Ingresos</Text>
                <Text style={styles.th}>Gastos</Text>
                <Text style={styles.th}>Ganancia neta</Text>
              </View>
              {monthly.map((m, i) => (
                <View key={m.month} style={i === monthly.length - 1 ? styles.trLast : styles.tr}>
                  <Text style={styles.td}>{m.label}</Text>
                  <Text style={styles.td}>{fmtMoney(m.income)}</Text>
                  <Text style={styles.td}>{fmtMoney(m.expense)}</Text>
                  <Text style={styles.td}>{fmtMoney(m.profit)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {includeExpenseCategories && expenseCategories.length > 0 && (
          <BarChartSection title="Gastos por categoría" data={expenseCategories} />
        )}

        {includeClients && (
          <View>
            <Text style={styles.sectionTitle}>Clientes ({clientCount} activos)</Text>
            <View style={styles.table}>
              <View style={styles.tr}>
                <Text style={styles.th}>Cliente</Text>
                <Text style={styles.th}>Ingresos históricos</Text>
              </View>
              {topClients.map((c, i) => (
                <View key={c.name} style={i === topClients.length - 1 ? styles.trLast : styles.tr}>
                  <Text style={styles.td}>{c.name}</Text>
                  <Text style={styles.td}>{fmtMoney(c.revenue)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text style={styles.footer}>{businessName} · Reporte generado automáticamente</Text>
      </Page>
    </Document>
  );
}
