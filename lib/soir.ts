/** « Ce soir » : règles partagées par le navigateur et le serveur. */
export const CATEGORIES = [
  { label: "Bars", one: "Bar", color: "#b79bff" },
  { label: "Restaurants", one: "Restaurant", color: "#ff7d9d" },
  { label: "Cafés", one: "Café", color: "#35d9b0" },
  { label: "Sur le pouce", one: "Sur le pouce", color: "#6fb7ff" },
  { label: "Boîtes de nuit", one: "Boîte de nuit", color: "#ffffff" },
] as const;

/** id OpenStreetMap, nom, catégorie, longitude, latitude, adresse */
export type Lieu = [string, string, number, number, number, string];
export type Soir = {
  dots: [number, number][];
  places: Record<string, { ici: number; vais: number }>;
  me: { ici: string | null; vais: string[]; visible: boolean };
};

const STEP_LNG = 0.003, STEP_LAT = 0.002;
const snap = (v: number, step: number) => Number((Math.round(v / step) * step).toFixed(3));
/** Position arrondie à une grille d'environ 200 m, ou null hors de Paris. */
export function zoneOf(lng: number, lat: number): [number, number] | null {
  const z: [number, number] = [snap(lng, STEP_LNG), snap(lat, STEP_LAT)];
  return z[0] >= 2.22 && z[0] <= 2.47 && z[1] >= 48.814 && z[1] <= 48.904 ? z : null;
}
