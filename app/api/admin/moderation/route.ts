import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { notify, sendMail } from "@/lib/notify";
import { jsonError, readBody } from "@/lib/api";

const Body = z.object({
  op: z.enum(["ban", "unban", "remove", "restore"]),
  id: z.string().uuid(),
  decision: z.string().trim().min(10).max(1000), // exposé des motifs (DSA art. 17)
});

/** Bloquer ou réactiver un compte, retirer ou remettre une annonce. La personne reçoit le motif. */
export async function POST(req: Request) {
  if (!(await requireAdmin())) return jsonError("Accès refusé.", 403);
  const body = await readBody(req, Body);
  if (!body) return jsonError("Écris un motif d'au moins 10 caractères.");
  const { op, id, decision } = body;
  const db = supabaseAdmin;

  let userId = id;
  let title = "";
  if (op === "ban" || op === "unban") {
    const { data, error } = await db.from("users").update({ is_banned: op === "ban" }).eq("id", id).eq("is_admin", false).eq("is_banned", op !== "ban").select("id").maybeSingle();
    if (error) return jsonError("Action impossible. Réessaie.", 500);
    if (!data) return jsonError("Ce compte a déjà changé d'état, ou c'est un administrateur.", 409);
    if (op === "ban") {
      await db.from("listings").update({ status: "removed" }).eq("seller_id", id).eq("status", "active");
      await db.from("gigs").update({ status: "cancelled" }).eq("requester_id", id).eq("status", "open");
    }
  } else {
    const { data: l } = await db.from("listings").select("seller_id, title, seller:users!listings_seller_id_fkey(is_banned)").eq("id", id).maybeSingle();
    if (!l) return jsonError("Annonce introuvable.", 404);
    if (op === "restore" && (l.seller as unknown as { is_banned: boolean } | null)?.is_banned) return jsonError("Réactive d'abord le compte du vendeur.", 409);
    const { data, error } = await db.from("listings").update({ status: op === "remove" ? "removed" : "active" }).eq("id", id).eq("status", op === "remove" ? "active" : "removed").select("id").maybeSingle();
    if (error) return jsonError("Action impossible. Réessaie.", 500);
    if (!data) return jsonError("Cette annonce a changé d'état. Recharge la page.", 409);
    userId = l.seller_id;
    title = l.title;
  }

  const text = {
    ban: ["Ton compte FIGO est bloqué", "Ton compte est bloqué et tes annonces sont retirées."],
    unban: ["Ton compte FIGO est réactivé", "Ton compte est de nouveau actif. Tes annonces retirées ne reviennent pas toutes seules."],
    remove: ["Ton annonce FIGO est retirée", `Ton annonce « ${title} » est retirée.`],
    restore: ["Ton annonce FIGO est de nouveau en ligne", `Ton annonce « ${title} » est de nouveau en ligne.`],
  }[op];
  await notify(userId, { kind: op === "ban" ? "account_banned" : "content_removed", title: `${text[1]} Motif : ${decision}`, href: "/legal/cgu#moderation" });
  const sent = await sendMail(userId, text[0], `${text[1]}\n\nMotif : ${decision}\n\nTu peux contester cette décision : ${process.env.NEXT_PUBLIC_APP_URL ?? ""}/legal/cgu#moderation`);
  return NextResponse.json({ ok: true, notice: sent ? "C'est fait, la personne est prévenue par e-mail." : "C'est fait, mais l'e-mail n'est pas parti. La personne est prévenue dans FIGO." });
}
