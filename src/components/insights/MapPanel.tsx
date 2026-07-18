"use client";

import "leaflet/dist/leaflet.css";
import { useMemo, useState, useTransition } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMapEvents } from "react-leaflet";
import { fmtMoney } from "@/lib/format";
import { geocodeClient, setClientPin } from "@/lib/geo-actions";

export type MapClient = {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  revenue: number;
};

const CR_CENTER: [number, number] = [9.7489, -83.7534];

function radiusFor(revenue: number, max: number) {
  if (max <= 0) return 8;
  return 6 + Math.sqrt(revenue / max) * 24;
}

function PinPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPanel({ clients }: { clients: MapClient[] }) {
  const located = clients.filter((c) => c.lat != null && c.lng != null);
  const unlocated = clients.filter((c) => c.lat == null || c.lng == null);
  const maxRevenue = Math.max(0, ...clients.map((c) => c.revenue));

  const [pinningFor, setPinningFor] = useState<string | null>(null);
  const [status, setStatus] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const center = useMemo<[number, number]>(() => {
    if (located.length === 0) return CR_CENTER;
    return [
      located.reduce((s, c) => s + (c.lat ?? 0), 0) / located.length,
      located.reduce((s, c) => s + (c.lng ?? 0), 0) / located.length,
    ];
  }, [located]);

  function geocode(client: MapClient) {
    startTransition(async () => {
      const result = await geocodeClient(client.id, client.address ?? "");
      setStatus((s) => ({ ...s, [client.id]: result.ok ? "" : result.message ?? "Error" }));
    });
  }

  function handlePick(lat: number, lng: number) {
    if (!pinningFor) return;
    startTransition(async () => {
      await setClientPin(pinningFor, lat, lng);
      setPinningFor(null);
    });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <div className="card elev-sm" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ height: 460 }}>
          <MapContainer center={center} zoom={located.length ? 9 : 8} style={{ height: "100%", width: "100%" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {pinningFor && <PinPicker onPick={handlePick} />}
            {located.map((c) => (
              <CircleMarker
                key={c.id}
                center={[c.lat as number, c.lng as number]}
                radius={radiusFor(c.revenue, maxRevenue)}
                pathOptions={{
                  color: "var(--color-accent)",
                  fillColor: "var(--color-accent-500)",
                  fillOpacity: 0.55,
                  weight: 1.5,
                }}
              >
                <Tooltip direction="top">
                  <strong>{c.name}</strong>
                  <br />
                  {fmtMoney(c.revenue)} en ingresos históricos
                </Tooltip>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      </div>

      {pinningFor && (
        <p style={{ fontSize: 13, color: "var(--color-accent-300)" }}>
          Haz clic en el mapa para colocar el pin de este cliente.
        </p>
      )}

      {unlocated.length > 0 && (
        <div>
          <div className="wp-kicker">Clientes sin ubicación ({unlocated.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {unlocated.map((c) => (
              <div key={c.id} className="wp-row" style={{ cursor: "default" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <span className="wp-row-title">{c.name}</span>
                  <span className="wp-row-sub">{c.address ?? "Sin dirección"}</span>
                  {status[c.id] && <span style={{ fontSize: 12, color: "var(--color-danger)" }}>{status[c.id]}</span>}
                </div>
                <div style={{ display: "flex", gap: "var(--space-2)", flex: "none" }}>
                  <button type="button" className="btn btn-secondary" disabled={isPending} onClick={() => geocode(c)}>
                    Geocodificar
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => setPinningFor(c.id)}>
                    Colocar pin
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
