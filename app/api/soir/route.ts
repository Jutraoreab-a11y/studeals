import { NextResponse } from "next/server";
import { z } from "zod";
import ids from "@/data/lieux-paris-ids.json";
import { SLOW_DOWN, jsonError, member, readBody, tooMany } from "@/lib/api";
import { zoneOf, type Soir } from "@/lib/soir";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

const known = new Set<string>(ids);
const place = z.string().refine((s) => known.has(s));
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["ici", "vais", "annuler"]), place }).strict(),
  z.object({ action: z.literal("position"), lng: z.number(), lat: z.number() }).strict(),
  z.object({ action: z.literal("masquer") }).strict(),
]);
const HOUR = 3_600_000, MAX_PLANS = 10;
const inMs = (ms: number) => new Date(Date.now() + ms).toISOString();

/** La soirée se termine à 6 h du matin, heure de Paris. */
function endOfNight() {
  const [h, m] = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" })
    .formatToParts(new Date()).filter((p) => p.type === "hour" || p.type === "minute").map((p) => Number(p.value));
  return inMs((((6 * 60 - h * 60 - m + 1440) % 1440) || 1440) * 60_000);
}

/** Points et totaux seulement : aucun nom, aucun identifiant de membre ne sort d'ici. */
async function state(userId: string): Promise<Soir> {
  const rows: { user_id: string; kind: string; place_id: string | null; lng: number | null; lat: number | null }[] = [];
  for (let from = 0; from < 20_000; from += 1000) {
    const { data, error } = await db.from("soir_presences").select("user_id, kind, place_id, lng, lat")
      .gt("until", new Date().toISOString()).order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) break;
  }
  const out: Soir = { dots: [], places: {}, me: { ici: null, vais: [], visible: false } };
  const zones = new Map<string, [number, number]>();
  for (const r of rows) {
    const mine = r.user_id === userId;
    if (r.kind === "zone") {
      zones.set(`${r.lng},${r.lat}`, [Number(r.lng), Number(r.lat)]);
      if (mine) out.me.visible = true;
      continue;
    }
    const p = (out.places[r.place_id!] ??= { ici: 0, vais: 0 });
    p[r.kind as "ici" | "vais"]++;
    if (mine && r.kind === "ici") out.me.ici = r.place_id;
    if (mine && r.kind === "vais") out.me.vais.push(r.place_id!);
  }
  out.dots = [...zones.values()];
  return out;
}
const reply = async (id: string) => NextResponse.json(await state(id), { headers: { "Cache-Control": "no-store" } });

export async function GET() {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`soir:${me.id}`, 60, 600)) return SLOW_DOWN();
  try { return await reply(me.id); } catch (e) { console.error("[ce soir]", (e as Error).message); return jsonError("Carte indisponible pour le moment.", 502); }
}

export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`soir-ecrit:${me.id}`, 60, 600)) return SLOW_DOWN();
  const b = await readBody(req, Body);
  if (!b) return jsonError("Demande invalide.");
  const t = () => db.from("soir_presences");
  const leave = () => t().delete().eq("user_id", me.id).in("kind", ["ici", "zone"]);
  try {
    await t().delete().lt("until", new Date().toISOString());
    let error: { code?: string; message: string } | null = null;
    if (b.action === "masquer") ({ error } = await leave());
    else if (b.action === "annuler") ({ error } = await t().delete().eq("user_id", me.id).eq("place_id", b.place));
    else if (b.action === "position") {
      const zone = zoneOf(b.lng, b.lat);
      if (!zone) return jsonError("La carte ne couvre que Paris pour l'instant.");
      // Déjà « J'y suis » quelque part : un seul point par personne, on garde le lieu choisi.
      const { data: here } = await t().select("id").eq("user_id", me.id).eq("kind", "ici").gt("until", new Date().toISOString()).maybeSingle();
      if (!here) {
        ({ error } = await leave());
        if (!error) ({ error } = await t().insert({ user_id: me.id, kind: "zone", lng: zone[0], lat: zone[1], until: inMs(HOUR) }));
      }
    } else if (b.action === "ici") {
      ({ error } = await leave());
      if (!error) ({ error } = await t().delete().eq("user_id", me.id).eq("place_id", b.place));
      if (!error) ({ error } = await t().insert({ user_id: me.id, kind: "ici", place_id: b.place, until: inMs(3 * HOUR) }));
    } else {
      const { count } = await t().select("id", { count: "exact", head: true }).eq("user_id", me.id).eq("kind", "vais");
      if ((count ?? 0) >= MAX_PLANS) return jsonError(`Tu as déjà choisi ${MAX_PLANS} endroits ce soir.`);
      ({ error } = await t().insert({ user_id: me.id, kind: "vais", place_id: b.place, until: endOfNight() }));
    }
    if (error && error.code !== "23505") throw new Error(error.message); // 23505 : double appui, déjà enregistré
    return await reply(me.id);
  } catch (e) {
    console.error("[ce soir]", (e as Error).message);
    return jsonError("Impossible pour le moment. Réessaie.", 502);
  }
}
