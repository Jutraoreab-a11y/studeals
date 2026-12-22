"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CityInput } from "@/components/CityInput";

/** Change la ville affichée sur la page courante. */
export function CityFilter({ city }: { city: string }) {
  const router = useRouter();
  const path = usePathname();
  const [value, setValue] = useState(city);
  const [pending, start] = useTransition();
  return (
    <form className="flex max-w-lg gap-2.5" onSubmit={(e) => { e.preventDefault(); start(() => router.push(value.trim() ? `${path}?ville=${encodeURIComponent(value.trim())}` : `${path}?ville=`)); }}>
      <div className="min-w-0 flex-1"><CityInput value={value} onChange={setValue} label="Ville" placeholder="Ta ville" /></div>
      <button disabled={pending} className="btn btn-main">{pending ? "…" : "Voir"}</button>
    </form>
  );
}
