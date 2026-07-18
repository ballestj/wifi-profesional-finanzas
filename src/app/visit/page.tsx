import { supabase } from "@/lib/supabase";
import type { Equipment } from "@/lib/types";
import VisitWizard from "@/components/VisitWizard";

export default async function VisitPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const { client: clientId } = await searchParams;

  let initialClient: { id: string; name: string } | null = null;
  let initialEquipment: Equipment[] = [];

  if (clientId) {
    const { data: client } = await supabase
      .from("clients")
      .select("id, name")
      .eq("id", clientId)
      .single<{ id: string; name: string }>();

    if (client) {
      initialClient = client;
      const { data: equipment } = await supabase
        .from("equipment")
        .select("*")
        .eq("client_id", clientId)
        .eq("status", "active")
        .order("install_date")
        .returns<Equipment[]>();
      initialEquipment = equipment ?? [];
    }
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <VisitWizard initialClient={initialClient} initialEquipment={initialEquipment} />
    </div>
  );
}
