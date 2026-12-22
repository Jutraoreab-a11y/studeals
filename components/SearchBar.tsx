"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CityInput } from "@/components/CityInput";
import { CATEGORIES } from "@/lib/listings";

/** Ce que je cherche + dans quelle ville + quelle catégorie. */
export function SearchBar({ q = "", city = "", cat = "" }: { q?: string; city?: string; cat?: string }) {
  const router = useRouter();
  const [what, setWhat] = useState(q);
  const [where, setWhere] = useState(city);
  const [which, setWhich] = useState(cat);
  const [pending, start] = useTransition();
  const known = !which || (CATEGORIES as readonly string[]).includes(which);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (what.trim()) p.set("q", what.trim());
    if (where.trim()) p.set("ville", where.trim());
    if (which) p.set("cat", which);
    start(() => router.push(`/marketplace${p.size ? `?${p}` : ""}`));
  }

  return (
    <form onSubmit={go} role="search" className="grid gap-2.5 md:grid-cols-[1.4fr_1fr_1fr_auto]">
      <input type="search" enterKeyHint="search" value={what} onChange={(e) => setWhat(e.target.value)} maxLength={60} placeholder="Qu'est-ce que tu cherches ?" aria-label="Que cherches-tu ?" className="field" />
      <CityInput value={where} onChange={setWhere} label="Dans quelle ville ?" placeholder="Toutes les villes" />
      <select value={which} onChange={(e) => setWhich(e.target.value)} aria-label="Catégorie" className="field">
        <option value="">Toutes les catégories</option>
        {!known && <option value={which}>{which}</option>}
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <button disabled={pending} className="btn btn-main">{pending ? "Recherche…" : "Rechercher"}</button>
    </form>
  );
}
