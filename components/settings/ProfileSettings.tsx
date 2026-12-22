"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { CityInput } from "@/components/CityInput";
import { useToast } from "@/components/Toaster";
import { call, sendPhoto } from "@/lib/auth-client";
import { Row, Section, linkBtn, primary } from "./Section";

export function ProfileSettings({ name, avatarUrl, city: saved }: { name: string; avatarUrl: string | null; city: string }) {
  const router = useRouter();
  const toast = useToast();
  const [first, setFirst] = useState(name);
  const [city, setCity] = useState(saved);
  const [busy, setBusy] = useState(false);

  async function save(body: Record<string, unknown>, done: string) {
    setBusy(true);
    const { error } = await call("/api/account/profile", "PATCH", body);
    setBusy(false);
    toast(error ?? done);
    if (!error) router.refresh();
  }
  async function photo(file: File) {
    setBusy(true);
    const { url, error } = await sendPhoto(file, "profil");
    if (!url) { setBusy(false); return toast(error!); }
    await save({ avatar_url: url }, "Photo mise à jour.");
  }

  return (
    <Section title="Profil">
      <Row label={<span className="flex items-center gap-3"><Avatar name={name} url={avatarUrl} size={56} /> Photo</span>} action={
        <span className="flex items-center gap-4">
          {avatarUrl && <button onClick={() => save({ avatar_url: null }, "Photo retirée.")} disabled={busy} className={linkBtn}>Retirer</button>}
          <label className={`${linkBtn} cursor-pointer`}>{busy ? "Un instant…" : "Changer"}
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) photo(f); e.target.value = ""; }} />
          </label>
        </span>
      } />
      <form className="grid gap-4 py-5" onSubmit={(e) => {
        e.preventDefault();
        if (first.trim().length < 2) return toast("Prénom : 2 caractères minimum.");
        save({ display_name: first.trim(), ...(city.trim().length >= 2 ? { city: city.trim() } : {}) }, "Profil enregistré.");
      }}>
        <label className="block font-semibold">Prénom<input value={first} onChange={(e) => setFirst(e.target.value)} maxLength={20} autoComplete="given-name" className="field mt-1.5" /></label>
        <div><p className="mb-1.5 font-semibold">Ta ville</p><CityInput value={city} onChange={setCity} label="Ta ville" placeholder="Tape les premières lettres" /></div>
        <button disabled={busy} className={`${primary} justify-self-start`}>Enregistrer</button>
      </form>
    </Section>
  );
}
