import { jsonError } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient, getProfile } from "@/lib/supabase/server";

/** RGPD, droit d'accès et de portabilité : toutes les données du compte en JSON. */
export async function GET() {
  const me = await getProfile();
  if (!me) return jsonError("Connecte-toi.", 401);
  const supabase = await createClient(); // RLS : uniquement ce que la personne a le droit de voir
  const [annonces, demandes, propositions, messages, alertes, notifications, sorties, commandes, fiscal, prix, annales, copies, teach] = await Promise.all([
    supabase.from("listings").select("*").eq("seller_id", me.id),
    supabase.from("gigs").select("*").eq("requester_id", me.id),
    supabase.from("gig_applications").select("*").eq("worker_id", me.id),
    supabase.from("messages").select("sender_id, recipient_id, body, created_at"),
    supabase.from("alerts").select("keyword, max_price, city"),
    supabase.from("notifications").select("kind, title, created_at"),
    supabaseAdmin.from("soir_presences").select("kind, place_id, lng, lat, until").eq("user_id", me.id),
    supabase.from("transactions").select("id, type, title, buyer_id, seller_id, amount, shipping, platform_fee, seller_fee, seller_total, relay, delivery, status, is_test, ship_address, tracking, created_at, closed_at").or(`buyer_id.eq.${me.id},held_at.not.is.null`),
    supabaseAdmin.from("seller_tax_info").select("*").eq("user_id", me.id).maybeSingle(),
    supabase.from("offers").select("listing_id, gig_id, amount, status, updated_at"),
    supabase.from("teach_past_papers").select("*").eq("user_id", me.id),
    supabase.from("teach_attempts").select("*").eq("user_id", me.id),
    supabaseAdmin.from("internal_teach_subscriptions").select("status, current_period_end, cancel_at_period_end").eq("user_id", me.id).maybeSingle(),
  ]);
  const profil = { id: me.id, email: me.email, prenom: me.display_name, ville: me.city, photo: me.avatar_url, cree_le: me.created_at };
  return new Response(JSON.stringify({
    exporte_le: new Date().toISOString(), profil, annonces: annonces.data, demandes: demandes.data, propositions: propositions.data,
    messages: messages.data, alertes: alertes.data, notifications: notifications.data, sorties: sorties.data, commandes: commandes.data, propositions_de_prix: prix.data, informations_fiscales: fiscal.data,
    teach: { annales: annales.data, corrections: copies.data, abonnement: teach.data },
  }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mes-donnees-figo.json"',
      "Cache-Control": "no-store",
    },
  });
}
