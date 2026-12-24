import { NextResponse } from "next/server";
import { z } from "zod";
import { SLOW_DOWN, jsonError, member, readBody, tooMany } from "@/lib/api";
import { euros } from "@/lib/format";
import { notify } from "@/lib/notify";
import { isAgreed } from "@/lib/offers";
import { MAX_PRICE, MIN_PRICE } from "@/lib/pricing";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import type { Offer } from "@/types/database";

const amount = z.number().min(MIN_PRICE).max(MAX_PRICE).transform((n) => Math.round(n * 100) / 100);
const Body = z.union([z.object({ listingId: z.string().uuid(), amount }).strict(), z.object({ gigId: z.string().uuid(), amount }).strict()]);

/** Un acheteur ou un volontaire propose son prix. */
export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`offre:${me.id}`, 30, 3600)) return SLOW_DOWN();
  const body = await readBody(req, Body);
  if (!body) return jsonError(`Propose un montant entre ${MIN_PRICE} et ${MAX_PRICE} €.`);
  const listing = "listingId" in body;
  const kind = listing ? "listing_id" : "gig_id", ref = listing ? body.listingId : body.gigId;

  const { data } = listing
    ? await db.from("listings").select("title, price, status, category, owner:seller_id").eq("id", ref).maybeSingle()
    : await db.from("gigs").select("title, price:reward_amount, status, category, owner:requester_id").eq("id", ref).maybeSingle();
  const item = data as { title: string; price: number; status: string; category: string; owner: string } | null;
  if (!item || item.status !== (listing ? "active" : "open")) return jsonError("Cette annonce n'est plus disponible.", 409);
  if (item.owner === me.id) return jsonError("C'est ta propre annonce.");
  if (listing && (item.category !== "goods" || Number(item.price) < MIN_PRICE)) return jsonError("Le prix de cette annonce ne se discute pas sur FIGO.");
  if (listing ? body.amount >= Number(item.price) : body.amount === Number(item.price)) return jsonError(listing ? "Propose moins que le prix affiché, ou achète directement." : "C'est déjà le montant proposé.");

  const { data: before } = await db.from("offers").select("*").eq(kind, ref).eq("member_id", me.id).maybeSingle();
  if (isAgreed(before as Offer | null)) return jsonError("Vous êtes déjà d'accord sur un prix.", 409);
  if (!listing) {
    const { error } = await db.from("gig_applications").upsert({ gig_id: ref, worker_id: me.id }, { onConflict: "gig_id,worker_id", ignoreDuplicates: true });
    if (error) return jsonError("Proposition impossible pour le moment.", 500);
  }
  const { error } = await db.from("offers").upsert({
    [kind]: ref, member_id: me.id, owner_id: item.owner, amount: body.amount, last_by: me.id, status: "pending", updated_at: new Date().toISOString(),
  }, { onConflict: `${kind},member_id` });
  if (error) return jsonError("Proposition impossible pour le moment.", 500);
  await notify(item.owner, { kind: "offer", href: listing ? `/marketplace/${ref}` : `/gigs/${ref}`, title: `${me.display_name || "Un membre"} te propose ${euros(body.amount)} pour « ${item.title} ».` });
  return NextResponse.json({ ok: true });
}
