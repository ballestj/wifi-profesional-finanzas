"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { supabase } from "@/lib/supabase";

type ClientRow = {
  id: string;
  name: string;
  address: string | null;
  equipment: { count: number }[];
};

export default function ClientListPane() {
  const pathname = usePathname();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("clients")
      .select("id, name, address, equipment(count)")
      .order("name")
      .returns<ClientRow[]>()
      .then(({ data }) => {
        setClients(data ?? []);
        setLoading(false);
      });
  }, []);

  const filtered = clients.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="split-pane-list">
      <div className="field" style={{ margin: 0, position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: 10, top: 11, color: "var(--color-neutral-500)" }} />
        <input
          className="input"
          style={{ paddingLeft: 30 }}
          placeholder="Buscar cliente…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
        {filtered.map((client) => {
          const count = client.equipment?.[0]?.count ?? 0;
          const active = pathname === `/clients/${client.id}`;
          return (
            <Link
              key={client.id}
              href={`/clients/${client.id}`}
              className={`wp-row${active ? " active" : ""}`}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span className="wp-row-title">{client.name}</span>
                <span className="wp-row-sub">{client.address ?? "Sin dirección"}</span>
              </div>
              <span className="tag tag-neutral" style={{ flex: "none" }}>
                {count} equipo{count === 1 ? "" : "s"}
              </span>
            </Link>
          );
        })}
        {!loading && filtered.length === 0 && (
          <p className="text-muted" style={{ fontSize: 13 }}>No se encontraron clientes.</p>
        )}
      </div>
    </div>
  );
}
