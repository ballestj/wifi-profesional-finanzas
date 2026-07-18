"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AddExpenseDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  function openDialog() {
    setLabel("");
    setAmount("");
    setOpen(true);
  }

  async function save() {
    if (!label.trim() || !amount) return;
    setSaving(true);
    const { error } = await supabase.from("transactions").insert({
      type: "expense",
      amount: Number(amount),
      date: new Date().toISOString().slice(0, 10),
      category: "other",
      description: label.trim(),
    });
    setSaving(false);
    if (error) {
      alert(error.message);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button type="button" className="btn btn-secondary" onClick={openDialog}>
        + Registrar gasto
      </button>

      {open && (
        <div className="dialog-backdrop">
          <div className="dialog">
            <div className="dialog-title">Registrar gasto</div>
            <div className="dialog-body" style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
              <div className="field" style={{ margin: 0 }}>
                <label>Concepto</label>
                <input
                  className="input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>Monto</label>
                <input
                  className="input"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>
            </div>
            <div className="dialog-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!label.trim() || !amount || saving}
                onClick={save}
              >
                {saving ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
