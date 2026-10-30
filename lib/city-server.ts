import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { CITIES, CITY_COOKIE, isCitySlug } from "@/lib/city";
import type { City } from "@/types/database";

/** Ville courante (cookie) résolue en ligne `cities`. */
export async function getCurrentCity(): Promise<City> {
  const raw = (await cookies()).get(CITY_COOKIE)?.value;
  const slug = isCitySlug(raw) ? raw : "lille";
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("cities").select("*").eq("slug", slug).single();
    if (data) return data as City;
  } catch {
    // base injoignable : on continue avec la ville par défaut
  }
  // Base vide ou injoignable (mode démo) : la page s'affiche avec des listes vides au lieu de planter.
  console.warn(`[city] Ville « ${slug} » introuvable en base : migrations appliquées ?`);
  const fallback = CITIES.find((c) => c.slug === slug)!;
  return { id: "00000000-0000-4000-8000-000000000000", name: fallback.name, slug };
}
