"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CityInput } from "@/components/CityInput";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { GIG_CATEGORIES } from "@/lib/format";
import { MAX_PRICE, MIN_PRICE } from "@/lib/pricing";

export function GigForm({ city: home }: { city: string }) {
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("moving");
  const [city, setCity] = useState(home);
  const [reward, setReward] = useState("");
  const [description, setDescription] = useState("");
  const [sos, setSos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const amount = Number(reward.replace(",", "."));
    if (title.trim().length < 3) return setError("Dis en quelques mots ce dont tu as besoin.");
    if (city.trim().length < 2) return setError("Indique la ville.");
    if (!(amount >= MIN_PRICE && amount <= MAX_PRICE)) return setError(`Indique ce que tu proposes, entre ${MIN_PRICE} et ${MAX_PRICE} €.`);
    setBusy(true);
    setError(null);
    const { data, error } = await call("/api/gigs", "POST", { title: title.trim(), description: description.trim(), category, city: city.trim(), reward: amount, is_sos: sos });
    if (error) { setBusy(false); return setError(error); }
    toast("Ta demande est en ligne.");
    router.replace(`/gigs/${data!.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
      <label className="block font-semibold">Ce dont tu as besoin
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Monter un canapé au 3e étage" className="field mt-1.5" />
      </label>
      <label className="block font-semibold">Type
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="field mt-1.5">
          {GIG_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
      </label>
      <div className="grid gap-6 sm:grid-cols-2">
        <div><p className="mb-1.5 font-semibold">Ville</p><CityInput value={city} onChange={setCity} label="Ville" placeholder="Tape les premières lettres" /></div>
        <label className="block font-semibold">Tu proposes (€)
          <input inputMode="decimal" value={reward} onChange={(e) => setReward(e.target.value.replace(/[^\d.,]/g, ""))} maxLength={7} placeholder={`${MIN_PRICE} minimum`} className="field mt-1.5" />
        </label>
      </div>
      <label className="block font-semibold">Détails <span className="font-normal text-ink-soft">(facultatif)</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={3000} placeholder="Quand, quartier, durée" className="field mt-1.5" />
      </label>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" checked={sos} onChange={(e) => setSos(e.target.checked)} className="h-6 w-6 shrink-0 accent-[#ffe14d]" />
        <span><b>C&apos;est urgent</b> : prévenir les membres de cette ville</span>
      </label>
      {error && <p role="alert" className="rounded-2xl border-2 border-signal p-4">{error}</p>}
      <button disabled={busy} className="btn btn-main w-full text-lg">{busy ? "Un instant…" : "Publier ma demande"}</button>
    </form>
  );
}
