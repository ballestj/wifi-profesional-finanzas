import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
  );
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

type SeedExpense = {
  item: string;
  qty: number;
  unit_cost: number;
  total_cost: number;
};

type SeedVisitItem = {
  action_type: "install" | "update" | "maintenance" | "removal";
  equipment_type: string | null;
  new_value: string;
  notes: string | null;
};

type SeedVisit = {
  date: string;
  date_label_raw: string;
  total_amount: number;
  notes: string | null;
  visit_items: SeedVisitItem[];
  expenses: SeedExpense[];
};

type SeedClient = {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  visits: SeedVisit[];
};

function categorizeExpense(item: string): string {
  const lower = item.toLowerCase();
  if (/diesel|gasolina|uber|combustible/.test(lower)) return "fuel";
  if (/comida|almuerzo/.test(lower)) return "other";
  return "equipment_purchase";
}

function categorizeVisit(items: SeedVisitItem[]): string {
  if (items.some((i) => i.action_type === "install")) return "install";
  if (items.some((i) => i.action_type === "maintenance")) return "maintenance";
  return "other";
}

async function main() {
  const seedPath = path.join(process.cwd(), "reference-data", "seed_data.json");
  const { clients } = JSON.parse(readFileSync(seedPath, "utf-8")) as {
    clients: SeedClient[];
  };

  for (const client of clients) {
    const { data: clientRow, error: clientError } = await supabase
      .from("clients")
      .insert({
        name: client.name,
        address: client.address,
        phone: client.phone,
        email: client.email,
      })
      .select()
      .single();

    if (clientError) throw clientError;
    console.log(`Inserted client: ${clientRow.name} (${clientRow.id})`);

    for (const visit of client.visits) {
      const { data: visitRow, error: visitError } = await supabase
        .from("visits")
        .insert({
          client_id: clientRow.id,
          date: visit.date,
          total_amount: visit.total_amount,
          notes: visit.notes,
        })
        .select()
        .single();

      if (visitError) throw visitError;

      for (const item of visit.visit_items) {
        let equipmentId: string | null = null;

        if (item.action_type === "install") {
          const { data: equipmentRow, error: equipmentError } = await supabase
            .from("equipment")
            .insert({
              client_id: clientRow.id,
              type: item.equipment_type ?? "other",
              model: item.new_value,
              install_date: visit.date,
              notes: item.notes,
            })
            .select()
            .single();

          if (equipmentError) throw equipmentError;
          equipmentId = equipmentRow.id;
        }

        const { error: visitItemError } = await supabase.from("visit_items").insert({
          visit_id: visitRow.id,
          equipment_id: equipmentId,
          action_type: item.action_type,
          new_value: item.new_value,
          notes: item.notes,
        });

        if (visitItemError) throw visitItemError;
      }

      const { error: incomeError } = await supabase.from("transactions").insert({
        type: "income",
        amount: visit.total_amount,
        date: visit.date,
        client_id: clientRow.id,
        visit_id: visitRow.id,
        category: categorizeVisit(visit.visit_items),
        description: visit.notes,
      });

      if (incomeError) throw incomeError;

      for (const expense of visit.expenses) {
        const { error: expenseError } = await supabase.from("transactions").insert({
          type: "expense",
          amount: expense.total_cost,
          date: visit.date,
          client_id: clientRow.id,
          visit_id: visitRow.id,
          category: categorizeExpense(expense.item),
          description: expense.item,
        });

        if (expenseError) throw expenseError;
      }

      console.log(
        `  visit ${visit.date}: ${visit.visit_items.length} item(s), ${visit.expenses.length} expense(s)`
      );
    }
  }

  console.log("Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
