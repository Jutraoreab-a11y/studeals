import "server-only";
import { PARCELS, parcelOf } from "@/lib/pricing";

/**
 * Bordereaux Mondial Relay par Boxtal (API v3). Deux comptes séparés : le vrai, facturé, et celui d'essai,
 * gratuit, utilisé seulement par les commandes TEST100. Sans clé, l'option n'apparaît pas.
 */
const OFFER = "MONR-CpourToi";
const access = (test: boolean) => {
  const key = test ? process.env.BOXTAL_TEST_KEY : process.env.BOXTAL_KEY;
  const secret = test ? process.env.BOXTAL_TEST_SECRET : process.env.BOXTAL_SECRET;
  if (!key || !secret) return null;
  const base = key === "banc" ? process.env.BOXTAL_BENCH_URL || "http://127.0.0.1:4987" : test ? "https://api.boxtal.build" : "https://api.boxtal.com";
  return { base, auth: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` };
};
export const labelsOpen = (test: boolean) => !!access(test);
export const anyLabels = () => labelsOpen(false) || labelsOpen(true);

/** Refus clair du transporteur : rien n'a été commandé, on peut réessayer. */
export class LabelRefused extends Error {}

async function api<T>(test: boolean, method: string, path: string, body?: unknown): Promise<T> {
  const a = access(test);
  if (!a) throw new LabelRefused("service non branché");
  const res = await fetch(`${a.base}/shipping${path}`, {
    method, cache: "no-store", signal: AbortSignal.timeout(20_000),
    headers: { authorization: a.auth, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (res.status >= 400 && res.status < 500) {
    const e = (json?.errors ?? []).map((x: { code: string; parameters?: { field?: string }[] | null }) => [x.code, ...(x.parameters ?? []).map((p) => p.field)].join(" ")).join(", ");
    throw new LabelRefused(`${res.status} ${e}`);
  }
  if (!res.ok || !json) throw new Error(`transporteur ${res.status}`);
  return json.content as T;
}

export type Relay = { code: string; name: string; address: string; postal_code: string; city: string };
type Point = { parcelPoint: { code: string; name: string; location: { number?: string; street?: string; postalCode?: string; city?: string } } };

/** Points relais où l'acheteur peut retirer son colis, du plus proche au plus loin. */
export async function relays(test: boolean, postalCode: string): Promise<Relay[]> {
  const q = new URLSearchParams({ countryIsoCode: "FR", postalCode, operationType: "ARRIVAL", shippingOfferCode: OFFER });
  const list = await api<Point[]>(test, "GET", `/v3.2/parcel-point-by-shipping-offer?${q}`);
  return (list ?? []).slice(0, 12).map(({ parcelPoint: p }) => ({
    code: p.code, name: p.name, address: [p.location.number, p.location.street].filter(Boolean).join(" "),
    postal_code: p.location.postalCode ?? postalCode, city: p.location.city ?? "",
  }));
}

export type Party = { first: string; last: string; email: string; phone: string; line1: string; postal_code: string; city: string };
const party = (p: Party) => {
  const m = /^(\d+\s?(?:bis|ter|quater|[a-d])?)[\s,]+(.+)$/i.exec(p.line1.trim());
  return {
    type: "RESIDENTIAL",
    contact: { firstName: p.first, lastName: p.last, email: p.email, phone: p.phone },
    location: { ...(m ? { number: m[1], street: m[2] } : { street: p.line1.trim() }), postalCode: p.postal_code, city: p.city, countryIsoCode: "FR" },
  };
};
/** 06 12 34 56 78 → +33612345678 ; null si ce n'est pas un mobile français. */
export function mobile(s: string) {
  const d = s.replace(/[\s.()-]/g, "").replace(/^(\+33|0033)0?/, "0");
  return /^0[67]\d{8}$/.test(d) ? `+33${d.slice(1)}` : null;
}

let category: string | null = null;
async function contentId(test: boolean) {
  if (category) return category;
  const list = await api<{ id: string; label: string }[]>(test, "GET", "/v3.1/content-category?language=fr");
  const hit = [/occasion/i, /divers/i, /autre/i].map((r) => list.find((c) => r.test(c.label))).find(Boolean) ?? list[0];
  if (!hit) throw new LabelRefused("aucune catégorie de contenu");
  return (category = hit.id);
}

/** Commande le bordereau. Payant avec le vrai compte. */
export async function orderLabel(o: { test: boolean; id: string; title: string; value: number; parcel: number; relay: string; from: Party; to: Party }) {
  const box = (parcelOf(o.parcel) ?? PARCELS[1]).box;
  const id = await contentId(o.test);
  const r = await api<{ id: string; deliveryPriceExclTax?: { value: number } }>(o.test, "POST", "/v3.1/shipping-order", {
    insured: false, labelType: "PDF_A4", shippingOfferCode: OFFER,
    shipment: {
      externalId: `FIGO-${o.id}`, // le compte Boxtal sert à plusieurs marques : chaque envoi porte la sienne
      pickupPointCode: o.relay, fromAddress: party(o.from), toAddress: party(o.to),
      packages: [{
        type: "PARCEL", weight: o.parcel / 1000, length: box[0], width: box[1], height: box[2],
        value: { value: o.value, currency: "EUR" }, content: { id, description: `FIGO : ${o.title}` }, externalId: `FIGO-${o.id}`,
      }],
    },
  });
  return { id: r.id, cost: r.deliveryPriceExclTax?.value ?? null };
}
export const cancelLabel = (test: boolean, id: string) => api(test, "DELETE", `/v3.1/shipping-order/${encodeURIComponent(id)}`);

/** Lien temporaire vers le PDF, ou null tant qu'il n'est pas prêt. */
export async function labelUrl(test: boolean, id: string) {
  const docs = await api<{ url: string; type: string }[]>(test, "GET", `/v3.1/shipping-order/${encodeURIComponent(id)}/shipping-document`).catch(() => null);
  const url = docs?.find((d) => d.type === "LABEL")?.url;
  return url && /^https:\/\//.test(url) ? url : null;
}

const TEXT: Record<string, string> = {
  ANNOUNCED: "Bordereau créé, colis pas encore déposé", SHIPPED: "Colis déposé", IN_TRANSIT: "En route", OUT_FOR_DELIVERY: "Bientôt au point relais",
  FAILED_ATTEMPT: "Livraison retardée", REACHED_DELIVERY_PICKUP_POINT: "Disponible au point relais", DELIVERED: "Retiré par l'acheteur",
  RETURNED: "Retourné au vendeur", EXCEPTION: "Problème chez le transporteur",
};
/** Où en est le colis, ou null si le transporteur n'a encore rien dit. */
export async function track(test: boolean, id: string) {
  const list = await api<{ status: string; trackingNumber?: string; packageTrackingUrl?: string }[]>(test, "GET", `/v3.1/shipping-order/${encodeURIComponent(id)}/tracking`).catch(() => null);
  const t = list?.[0];
  if (!t) return null;
  const url = t.packageTrackingUrl && /^https?:\/\//.test(t.packageTrackingUrl) ? t.packageTrackingUrl : null;
  return { status: t.status, text: TEXT[t.status] ?? "En cours", number: t.trackingNumber?.slice(0, 60) ?? null, url, moving: !["ANNOUNCED", "EXCEPTION"].includes(t.status) };
}
