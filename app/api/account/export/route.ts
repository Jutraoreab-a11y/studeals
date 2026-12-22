import { jsonError } from "@/lib/api";
import { createClient, getProfile } from "@/lib/supabase/server";

/** RGPD, droit d'accès et de portabilité : toutes les données du compte en JSON. */
export async function GET() {
  const me = await getProfile();
  if (!me) return jsonError("Connecte-toi.", 401);
  const supabase = await createClient(); // RLS : uniquement ce que la personne a le droit de voir
  const [annonces, demandes, propositions, messages, alertes, notifications, sorties] = await Promise.all([
    supabase.from("listings").select("*").eq("seller_id", me.id),
    supabase.from("gigs").select("*").eq("requester_id", me.id),
    supabase.from("gig_applications").select("*").eq("worker_id", me.id),
    supabase.from("messages").select("sender_id, recipient_id, body, created_at"),
    supabase.from("alerts").select("keyword, max_price, city"),
    supabase.from("notifications").select("kind, title, created_at"),
    supabase.from("nightlife_checkins").select("venue_id, date"),
  ]);
  const profil = { id: me.id, email: me.email, prenom: me.display_name, ville: me.city, photo: me.avatar_url, cree_le: me.created_at };
  return new Response(JSON.stringify({
    exporte_le: new Date().toISOString(), profil, annonces: annonces.data, demandes: demandes.data, propositions: propositions.data,
    messages: messages.data, alertes: alertes.data, notifications: notifications.data, sorties: sorties.data,
  }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mes-donnees-figo.json"',
      "Cache-Control": "no-store",
    },
  });
}
