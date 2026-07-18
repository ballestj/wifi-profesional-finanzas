"use server";

import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";

export async function geocodeClient(clientId: string, address: string): Promise<{ ok: boolean; message?: string }> {
  if (!address.trim()) return { ok: false, message: "Este cliente no tiene dirección registrada." };

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
    `${address}, Costa Rica`
  )}`;

  const res = await fetch(url, {
    headers: { "User-Agent": "wifi-profesional-finanzas/1.0 (internal business tool)" },
  });

  if (!res.ok) return { ok: false, message: "El servicio de geocodificación no respondió." };

  const results = (await res.json()) as { lat: string; lon: string }[];
  if (!results.length) return { ok: false, message: "No se encontró esa dirección. Coloca el pin manualmente." };

  const { error } = await supabase
    .from("clients")
    .update({ lat: Number(results[0].lat), lng: Number(results[0].lon) })
    .eq("id", clientId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/insights");
  return { ok: true };
}

export async function setClientPin(clientId: string, lat: number, lng: number) {
  const { error } = await supabase.from("clients").update({ lat, lng }).eq("id", clientId);
  if (error) throw error;
  revalidatePath("/insights");
}
