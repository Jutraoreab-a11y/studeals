import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readBody } from "@/lib/api";
import { deletePhotos } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient, getProfile } from "@/lib/supabase/server";
import { stopNow } from "@/lib/teach/abonnement";
import { removeFiles } from "@/lib/teach/serveur";

/** Suppression du compte : contenus effacés, profil anonymisé, connexion bloquée. */
export async function POST(req: Request) {
  const me = await getProfile();
  if (!me) return jsonError("Connecte-toi.", 401);
  if (!(await readBody(req, z.object({ confirm: z.literal("SUPPRIMER") })))) return jsonError("Tape SUPPRIMER pour confirmer.");

  // De l'argent est encore en jeu : la commande doit d'abord se terminer.
  const { count: busy } = await supabaseAdmin.from("transactions").select("id", { count: "exact", head: true })
    .or(`and(status.in.(held,disputed),buyer_id.eq.${me.id}),and(status.in.(held,disputed),seller_id.eq.${me.id}),and(status.eq.released,seller_id.eq.${me.id},stripe_transfer_id.is.null)`);
  if (busy !== 0) return jsonError("Tu as une commande en cours ou de l'argent à recevoir. Termine d'abord dans « Achats et ventes ».", 409);

  // L'abonnement Teach s'arrête d'abord : un compte supprimé ne doit plus jamais être prélevé.
  try {
    await stopNow(me.id);
    const { data: pages } = await supabaseAdmin.from("teach_files").select("path").eq("user_id", me.id);
    await removeFiles((pages ?? []).map((p) => p.path as string));
  } catch (e) {
    console.error("[suppression teach]", (e as Error).message);
    return jsonError("Ton abonnement Teach n'a pas pu être arrêté. Rien n'a été supprimé : réessaie dans quelques minutes.", 502);
  }

  const { data: mine } = await supabaseAdmin.from("listings").select("images").eq("seller_id", me.id);
  await Promise.all([
    deletePhotos("listings", me.id, (mine ?? []).flatMap((l) => l.images as string[])),
    me.avatar_url ? deletePhotos("avatars", me.id, [me.avatar_url]) : null,
    supabaseAdmin.from("listings").delete().eq("seller_id", me.id),
    supabaseAdmin.from("gigs").update({ status: "cancelled" }).eq("requester_id", me.id).in("status", ["open", "in_progress"]),
    supabaseAdmin.from("gig_applications").delete().eq("worker_id", me.id),
    supabaseAdmin.from("offers").delete().or(`member_id.eq.${me.id},owner_id.eq.${me.id}`),
    supabaseAdmin.from("teach_attempts").delete().eq("user_id", me.id),
    supabaseAdmin.from("teach_past_papers").delete().eq("user_id", me.id),
    supabaseAdmin.from("alerts").delete().eq("user_id", me.id),
    supabaseAdmin.from("notifications").delete().eq("user_id", me.id),
    supabaseAdmin.from("soir_presences").delete().eq("user_id", me.id),
  ]);

  await (await createClient()).auth.signOut({ scope: "global" });
  const { error } = await supabaseAdmin.auth.admin.updateUserById(me.id, {
    email: `supprime-${me.id}@comptes-supprimes.invalid`, // libère l'adresse pour une future inscription
    user_metadata: { display_name: null, full_name: null, name: null, given_name: null, avatar_url: null, picture: null, email: null },
    ban_duration: "876000h",
  });
  if (error) return jsonError("Suppression incomplète. Reconnecte-toi et réessaie.", 500);
  // En dernier : la base vient de recopier l'adresse factice dans le profil.
  await supabaseAdmin.from("users").update({
    email: null, phone: null, display_name: null, avatar_url: null, city: null, birth_date: null, deleted_at: new Date().toISOString(),
  }).eq("id", me.id);
  return NextResponse.json({ ok: true });
}
