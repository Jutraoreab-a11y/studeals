import "server-only";
import { OFFER_HOURS } from "@/lib/pricing";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import type { Offer } from "@/types/database";

/** Un prix accepté vaut pour cette personne seulement, pendant 48 h. */
export const isAgreed = (o: Offer | null | undefined) =>
  !!o && o.status === "accepted" && Date.parse(o.updated_at) > Date.now() - OFFER_HOURS * 3_600_000;

export async function agreedOffer(kind: "listing_id" | "gig_id", id: string, memberId: string) {
  const { data } = await db.from("offers").select("*").eq(kind, id).eq("member_id", memberId).maybeSingle();
  return isAgreed(data as Offer | null) ? (data as Offer) : null;
}

/** Avant l'ouverture au public, un vrai paiement exige que les deux personnes soient des comptes d'essai. */
export async function isPayTester(userId: string) {
  const { data } = await db.from("users").select("pay_test").eq("id", userId).maybeSingle();
  return !!data?.pay_test;
}
