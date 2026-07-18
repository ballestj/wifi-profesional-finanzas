"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { supabase } from "@/lib/supabase";
import { confirmVisit, type StagedItem } from "@/lib/actions";
import {
  PAYMENT_METHODS,
  DEFAULT_CARD_FEE_PCT,
  DEFAULT_RENTA_WITHHOLDING_PCT,
  DEFAULT_IVA_WITHHOLDING_PCT,
} from "@/lib/format";
import type { Equipment } from "@/lib/types";

const EQUIPMENT_TYPES = ["router", "wifi", "camera", "software", "other"];

type ClientOption = { id: string; name: string };

export default function VisitWizard({
  initialClient,
  initialEquipment,
}: {
  initialClient: ClientOption | null;
  initialEquipment: Equipment[];
}) {
  const [step, setStep] = useState<1 | 2 | 3>(initialClient ? 2 : 1);
  const [client, setClient] = useState<ClientOption | null>(initialClient);
  const [equipment, setEquipment] = useState<Equipment[]>(initialEquipment);

  // Step 1 — client search / creation
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<ClientOption[]>([]);
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", address: "", phone: "", email: "" });
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!search.trim()) {
      setResults([]);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      const { data } = await supabase
        .from("clients")
        .select("id, name")
        .ilike("name", `%${search.trim()}%`)
        .limit(10)
        .returns<ClientOption[]>();
      setResults(data ?? []);
    }, 200);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search]);

  async function selectClient(c: ClientOption) {
    const { data } = await supabase
      .from("equipment")
      .select("*")
      .eq("client_id", c.id)
      .eq("status", "active")
      .order("install_date")
      .returns<Equipment[]>();
    setClient(c);
    setEquipment(data ?? []);
    setStep(2);
  }

  async function createNewClient() {
    if (!newClient.name.trim()) return;
    const { data, error } = await supabase
      .from("clients")
      .insert({
        name: newClient.name.trim(),
        address: newClient.address.trim() || null,
        phone: newClient.phone.trim() || null,
        email: newClient.email.trim() || null,
      })
      .select("id, name")
      .single<ClientOption>();
    if (error) {
      alert(error.message);
      return;
    }
    setClient(data);
    setEquipment([]);
    setShowNewClientForm(false);
    setStep(2);
  }

  // Step 2 — equipment actions
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updateText, setUpdateText] = useState("");
  const [stagedExisting, setStagedExisting] = useState<
    Record<string, { action_type: "maintenance" | "update"; old_value?: string; new_value?: string }>
  >({});
  const [showNewEquipForm, setShowNewEquipForm] = useState(false);
  const [newEquipType, setNewEquipType] = useState(EQUIPMENT_TYPES[0]);
  const [newEquipModel, setNewEquipModel] = useState("");
  const [stagedNew, setStagedNew] = useState<{ type: string; new_value: string }[]>([]);

  function toggleEquipExpand(id: string) {
    setExpandedId((cur) => (cur === id ? null : id));
    setUpdatingId(null);
    setUpdateText("");
  }
  function stageMaintenance(eq: Equipment) {
    setStagedExisting((prev) => ({ ...prev, [eq.id]: { action_type: "maintenance" } }));
    setExpandedId(null);
  }
  function startUpdate(eqId: string) {
    setUpdatingId(eqId);
    setUpdateText("");
  }
  function saveUpdate(eq: Equipment) {
    if (!updateText.trim()) return;
    setStagedExisting((prev) => ({
      ...prev,
      [eq.id]: { action_type: "update", old_value: eq.model, new_value: updateText.trim() },
    }));
    setExpandedId(null);
    setUpdatingId(null);
    setUpdateText("");
  }
  function removeStaged(eqId: string) {
    setStagedExisting((prev) => {
      const next = { ...prev };
      delete next[eqId];
      return next;
    });
    setExpandedId(null);
  }
  function addNewEquipment() {
    if (!newEquipModel.trim()) return;
    setStagedNew((prev) => [...prev, { type: newEquipType, new_value: newEquipModel.trim() }]);
    setNewEquipModel("");
  }
  function removeNewEquipment(index: number) {
    setStagedNew((prev) => prev.filter((_, i) => i !== index));
  }

  const stagedCount = Object.keys(stagedExisting).length + stagedNew.length;

  // Step 3 — amount + method
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [cardFeePct, setCardFeePct] = useState(String(DEFAULT_CARD_FEE_PCT));
  const [rentaPct, setRentaPct] = useState(String(DEFAULT_RENTA_WITHHOLDING_PCT));
  const [ivaPct, setIvaPct] = useState(String(DEFAULT_IVA_WITHHOLDING_PCT));
  const [isPending, startTransition] = useTransition();

  function pctToAmount(pct: string, total: number) {
    const n = Number(pct);
    if (!n) return null;
    return Math.round(total * (n / 100) * 100) / 100;
  }

  function handleConfirm() {
    if (!client || !amount) return;
    const totalAmount = Number(amount);
    const items: StagedItem[] = [
      ...Object.entries(stagedExisting).map(([equipment_id, s]) => ({
        kind: "existing" as const,
        equipment_id,
        action_type: s.action_type,
        old_value: s.old_value,
        new_value: s.new_value,
      })),
      ...stagedNew.map((n) => ({ kind: "new" as const, type: n.type, new_value: n.new_value })),
    ];
    startTransition(() => {
      confirmVisit({
        clientId: client.id,
        date: new Date().toISOString().slice(0, 10),
        totalAmount,
        paymentMethod: method,
        cardFee: method === "card" ? pctToAmount(cardFeePct, totalAmount) : null,
        rentaWithheld: method === "card" ? pctToAmount(rentaPct, totalAmount) : null,
        ivaWithheld: method === "card" ? pctToAmount(ivaPct, totalAmount) : null,
        notes: null,
        items,
      });
    });
  }

  function equipLabel(eq: Equipment) {
    return eq.type.charAt(0).toUpperCase() + eq.type.slice(1);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      {step === 1 && (
        <>
          <div style={{ fontSize: 12, color: "var(--color-neutral-400)" }}>Paso 1 de 3 · Cliente</div>
          <div className="field" style={{ margin: 0 }}>
            <input
              className="input"
              placeholder="Buscar cliente por nombre…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {results.map((c) => (
              <button
                key={c.id}
                type="button"
                className="wp-row"
                style={{ fontSize: 15, color: "var(--color-text)" }}
                onClick={() => selectClient(c)}
              >
                {c.name}
              </button>
            ))}
          </div>
          {search.trim() && results.length === 0 && (
            <div style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>
              Sin resultados para &quot;{search}&quot;.
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => setShowNewClientForm((v) => !v)}
          >
            + Agregar cliente nuevo
          </button>
          {showNewClientForm && (
            <div className="card elev-sm" style={{ padding: "var(--space-4)", display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
              <div className="field" style={{ margin: 0 }}>
                <label>Nombre</label>
                <input className="input" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>Dirección</label>
                <input className="input" value={newClient.address} onChange={(e) => setNewClient({ ...newClient, address: e.target.value })} />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>Teléfono</label>
                <input className="input" value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>Correo (opcional)</label>
                <input className="input" value={newClient.email} onChange={(e) => setNewClient({ ...newClient, email: e.target.value })} />
              </div>
              <button type="button" className="btn btn-primary btn-block" disabled={!newClient.name.trim()} onClick={createNewClient}>
                Crear y continuar
              </button>
            </div>
          )}
        </>
      )}

      {step === 2 && client && (
        <>
          <div style={{ fontSize: 12, color: "var(--color-neutral-400)" }}>Paso 2 de 3 · {client.name}</div>
          <div className="wp-kicker">Equipo actual — toca un item</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {equipment.map((eq) => {
              const staged = stagedExisting[eq.id];
              const expanded = expandedId === eq.id;
              const isUpdating = updatingId === eq.id;
              return (
                <div key={eq.id} style={{ borderRadius: "var(--radius-md)", background: "var(--color-neutral-800)", overflow: "hidden" }}>
                  <button
                    type="button"
                    onClick={() => toggleEquipExpand(eq.id)}
                    style={{
                      all: "unset", cursor: "pointer", display: "flex", width: "100%", boxSizing: "border-box",
                      alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)", padding: "var(--space-3)",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                      <span style={{ fontSize: 14, color: "var(--color-text)" }}>{equipLabel(eq)} — {eq.model}</span>
                      {staged && (
                        <span className="tag tag-accent" style={{ width: "fit-content", marginTop: 4 }}>
                          {staged.action_type === "maintenance" ? "Mantenimiento registrado" : `Actualizando a ${staged.new_value}`}
                        </span>
                      )}
                    </div>
                  </button>
                  {expanded && (
                    <div style={{ padding: "0 var(--space-3) var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                      {isUpdating ? (
                        <>
                          <div className="field" style={{ margin: 0 }}>
                            <label>Nuevo modelo</label>
                            <input
                              className="input"
                              placeholder="Ej. Ruijie RG-EW300 Pro"
                              value={updateText}
                              onChange={(e) => setUpdateText(e.target.value)}
                            />
                          </div>
                          <div style={{ display: "flex", gap: "var(--space-2)" }}>
                            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => { setUpdatingId(null); setUpdateText(""); }}>
                              Cancelar
                            </button>
                            <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={!updateText.trim()} onClick={() => saveUpdate(eq)}>
                              Guardar
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ display: "flex", gap: "var(--space-2)" }}>
                            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => stageMaintenance(eq)}>
                              Mantenimiento
                            </button>
                            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => startUpdate(eq.id)}>
                              Actualizar
                            </button>
                          </div>
                          {staged && (
                            <button type="button" className="btn btn-ghost" onClick={() => removeStaged(eq.id)}>
                              Quitar de esta visita
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {equipment.length === 0 && (
              <p className="text-muted" style={{ fontSize: 13 }}>Sin equipo activo para este cliente.</p>
            )}
          </div>

          <div className="wp-kicker">Equipo nuevo instalado en esta visita</div>
          <div className="card elev-sm" style={{ padding: "var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
              <select className="input" style={{ width: "auto" }} value={newEquipType} onChange={(e) => setNewEquipType(e.target.value)}>
                {EQUIPMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder="Modelo / descripción"
                value={newEquipModel}
                onChange={(e) => setNewEquipModel(e.target.value)}
              />
              <button type="button" className="btn btn-secondary" onClick={addNewEquipment}>Agregar</button>
            </div>
            {stagedNew.map((n, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--color-neutral-300)" }}>
                <span style={{ textTransform: "capitalize" }}>{n.type} — {n.new_value}</span>
                <button type="button" className="btn btn-ghost" onClick={() => removeNewEquipment(i)}>Quitar</button>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 12, color: "var(--color-neutral-400)" }}>
            {stagedCount ? `${stagedCount} acción(es) lista(s) para esta visita` : "Puedes continuar sin cambios de equipo"}
          </div>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>Atrás</button>
            <button type="button" className="btn btn-primary" style={{ flex: 2 }} onClick={() => setStep(3)}>Continuar</button>
          </div>
        </>
      )}

      {step === 3 && client && (
        <>
          <div style={{ fontSize: 12, color: "var(--color-neutral-400)" }}>Paso 3 de 3 · {client.name}</div>
          <div>
            <div className="wp-kicker">Resumen de la visita</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
              {Object.entries(stagedExisting).map(([eqId, s]) => {
                const eq = equipment.find((e) => e.id === eqId);
                const label = eq ? equipLabel(eq) : "";
                return (
                  <div key={eqId} style={{ fontSize: 14, color: "var(--color-text)" }}>
                    • {s.action_type === "maintenance" ? `Mantenimiento — ${label}` : `Actualización — ${label} a ${s.new_value}`}
                  </div>
                );
              })}
              {stagedNew.map((n, i) => (
                <div key={i} style={{ fontSize: 14, color: "var(--color-text)" }}>
                  • Instalación — {n.type} {n.new_value}
                </div>
              ))}
              {stagedCount === 0 && (
                <div style={{ fontSize: 13, color: "var(--color-neutral-400)" }}>Solo visita, sin cambios de equipo.</div>
              )}
            </div>
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Monto total pagado</label>
            <input
              className="input"
              inputMode="numeric"
              placeholder="₡0"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
            />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Método de pago</label>
            <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  className={`btn ${method === m.value ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setMethod(m.value)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {method === "card" && (
            <div className="card elev-sm" style={{ padding: "var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
              <div className="card-kicker">Comisión y retenciones (Credomatic)</div>
              <div style={{ display: "flex", gap: "var(--space-2)" }}>
                <div className="field" style={{ margin: 0, flex: 1 }}>
                  <label>Comisión %</label>
                  <input className="input" inputMode="decimal" value={cardFeePct} onChange={(e) => setCardFeePct(e.target.value)} />
                </div>
                <div className="field" style={{ margin: 0, flex: 1 }}>
                  <label>Renta %</label>
                  <input className="input" inputMode="decimal" value={rentaPct} onChange={(e) => setRentaPct(e.target.value)} />
                </div>
                <div className="field" style={{ margin: 0, flex: 1 }}>
                  <label>IVA %</label>
                  <input className="input" inputMode="decimal" value={ivaPct} onChange={(e) => setIvaPct(e.target.value)} />
                </div>
              </div>
              {amount && (
                <div style={{ fontSize: 12, color: "var(--color-neutral-400)" }}>
                  Neto estimado: {Math.round(Number(amount)
                    - (pctToAmount(cardFeePct, Number(amount)) ?? 0)
                    - (pctToAmount(rentaPct, Number(amount)) ?? 0)
                    - (pctToAmount(ivaPct, Number(amount)) ?? 0)
                  ).toLocaleString("es-CR")}
                </div>
              )}
            </div>
          )}
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(2)}>Atrás</button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 2 }}
              disabled={!amount || isPending}
              onClick={handleConfirm}
            >
              {isPending ? "Guardando…" : "Confirmar visita"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
