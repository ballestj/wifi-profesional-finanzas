"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";

export type StagedItem =
  | {
      kind: "existing";
      equipment_id: string;
      action_type: "maintenance" | "update" | "removal";
      old_value?: string | null;
      new_value?: string | null;
      notes?: string | null;
    }
  | {
      kind: "new";
      type: string;
      new_value: string;
      notes?: string | null;
    };

export async function confirmVisit(params: {
  clientId: string;
  date: string;
  totalAmount: number;
  paymentMethod: string;
  cardFee?: number | null;
  rentaWithheld?: number | null;
  ivaWithheld?: number | null;
  notes: string | null;
  items: StagedItem[];
}) {
  const { clientId, date, totalAmount, paymentMethod, cardFee, rentaWithheld, ivaWithheld, notes, items } = params;

  const { data: visit, error: visitError } = await supabase
    .from("visits")
    .insert({
      client_id: clientId,
      date,
      total_amount: totalAmount,
      notes,
    })
    .select()
    .single();

  if (visitError) throw visitError;

  for (const item of items) {
    if (item.kind === "new") {
      const { data: equipment, error: equipmentError } = await supabase
        .from("equipment")
        .insert({
          client_id: clientId,
          type: item.type,
          model: item.new_value,
          install_date: date,
          notes: item.notes ?? null,
        })
        .select()
        .single();

      if (equipmentError) throw equipmentError;

      const { error: itemError } = await supabase.from("visit_items").insert({
        visit_id: visit.id,
        equipment_id: equipment.id,
        action_type: "install",
        new_value: item.new_value,
        notes: item.notes ?? null,
      });

      if (itemError) throw itemError;
      continue;
    }

    const { error: itemError } = await supabase.from("visit_items").insert({
      visit_id: visit.id,
      equipment_id: item.equipment_id,
      action_type: item.action_type,
      old_value: item.old_value ?? null,
      new_value: item.new_value ?? null,
      notes: item.notes ?? null,
    });

    if (itemError) throw itemError;

    if (item.action_type === "update" && item.new_value) {
      const { error: updateError } = await supabase
        .from("equipment")
        .update({ model: item.new_value, updated_at: new Date().toISOString() })
        .eq("id", item.equipment_id);

      if (updateError) throw updateError;
    }

    if (item.action_type === "removal") {
      const { error: removalError } = await supabase
        .from("equipment")
        .update({ status: "removed", updated_at: new Date().toISOString() })
        .eq("id", item.equipment_id);

      if (removalError) throw removalError;
    }
  }

  const { error: incomeError } = await supabase.from("transactions").insert({
    type: "income",
    amount: totalAmount,
    date,
    client_id: clientId,
    visit_id: visit.id,
    category: items.some((i) => i.kind === "new") ? "install" : "maintenance",
    description: notes,
    payment_method: paymentMethod,
    card_fee: paymentMethod === "card" ? cardFee ?? null : null,
    renta_withheld: paymentMethod === "card" ? rentaWithheld ?? null : null,
    iva_withheld: paymentMethod === "card" ? ivaWithheld ?? null : null,
  });

  if (incomeError) throw incomeError;

  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/");
  redirect(`/clients/${clientId}`);
}
