import "server-only";
import communes from "@/data/communes.json";
import { norm } from "@/lib/listings";

/*
 * Toutes les communes françaises (données ouvertes geo.api.gouv.fr), les plus peuplées d'abord : « Lille (59) ».
 * Gardées dans l'application : réponse immédiate, aucune dépendance à un service extérieur.
 */
/** Les tirets, apostrophes et « st » ne doivent pas empêcher de trouver une ville. */
const simple = (s: string) => norm(s).replace(/[-'’]/g, " ").replace(/\bste\b/g, "sainte").replace(/\bst\b/g, "saint").replace(/\s+/g, " ").trim();
const LIST = (communes as string[]).map((label) => ({ label, full: simple(label), name: simple(label.replace(/ \([^)]*\)$/, "")) }));
const BY_FULL = new Map<string, string>();
const BY_NAME = new Map<string, string>();
for (const c of LIST) {
  if (!BY_FULL.has(c.full)) BY_FULL.set(c.full, c.label);
  if (!BY_NAME.has(c.name)) BY_NAME.set(c.name, c.label); // homonymes : la plus peuplée
}

export function searchCities(q: string, limit = 7): string[] {
  const s = simple(q.slice(0, 80));
  if (s.length < 2) return [];
  const exact: string[] = [], starts: string[] = [], inside: string[] = [];
  for (const c of LIST) {
    if (c.name === s || c.full === s) exact.push(c.label);
    else if (starts.length < limit && c.full.startsWith(s)) starts.push(c.label);
    else if (inside.length < limit && c.full.includes(` ${s}`)) inside.push(c.label);
  }
  return [...exact, ...starts, ...inside].slice(0, limit);
}

/** Écrit toujours la ville de la même façon, pour que la recherche et les alertes la retrouvent. */
export function canonicalCity(name: string): string {
  const typed = name.trim();
  return BY_FULL.get(simple(typed)) ?? BY_NAME.get(simple(typed)) ?? typed;
}
