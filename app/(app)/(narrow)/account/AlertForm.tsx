"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CityInput } from "@/components/CityInput";
import { useToast } from "@/components/Toaster";
import { createClient } from "@/lib/supabase/client";

type Alert = { id: string; keyword: string; max_price: number | null; city: string | null };

export function AlertForm({ userId, city: home, alerts }: { userId: string; city: string; alerts: Alert[] }) {
  const router = useRouter();
  const toast = useToast();
  const [keyword, setKeyword] = useState("");
  const [max, setMax] = useState("");
  const [city, setCity] = useState(home);
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (keyword.trim().length < 2) return toast("Écris au moins 2 lettres.");
    if (alerts.length >= 20) return toast("20 alertes maximum. Supprimes-en une d'abord.");
    setBusy(true);
    const { error } = await createClient().from("alerts").insert({
      user_id: userId, keyword: keyword.trim(), max_price: max ? Number(max) : null, city: city.trim().length >= 2 ? city.trim() : null,
    });
    setBusy(false);
    if (error) return toast("Alerte non enregistrée. Réessaie.");
    setKeyword(""); setMax("");
    toast("Alerte créée.");
    router.refresh();
  }
  async function remove(id: string) {
    const { error } = await createClient().from("alerts").delete().eq("id", id);
    if (error) return toast("Suppression impossible. Réessaie.");
    router.refresh();
  }

  return (
    <>
      {alerts.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-3xl bg-white">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-4 px-4 py-2">
              <span className="min-w-0 break-words"><b>{a.keyword}</b> <span className="text-ink-soft">{a.city ?? "toutes les villes"}{a.max_price ? `, ${a.max_price} € maximum` : ""}</span></span>
              <button onClick={() => remove(a.id)} aria-label={`Supprimer l'alerte ${a.keyword}`} className="min-h-11 px-2 underline">Supprimer</button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <input value={keyword} onChange={(e) => setKeyword(e.target.value)} maxLength={40} placeholder="Ce que tu cherches : vélo" aria-label="Mot recherché" className="field" />
        <CityInput value={city} onChange={setCity} label="Ville de l'alerte" placeholder="Toutes les villes" />
        <input value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="Prix maximum (facultatif)" aria-label="Prix maximum" className="field" />
        <button disabled={busy} className="btn btn-main">{busy ? "Un instant…" : "Créer l'alerte"}</button>
      </form>
    </>
  );
}
