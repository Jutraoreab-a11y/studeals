import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Notification affichée dans l'espace client. */
export async function notify(userId: string, n: { kind: string; title: string; href?: string }) {
  await supabaseAdmin.from("notifications").insert({ user_id: userId, kind: n.kind, title: n.title, href: n.href ?? null });
}

export async function notifyAdmins(n: { kind: string; title: string; href?: string }) {
  const { data } = await supabaseAdmin.from("users").select("id").eq("is_admin", true);
  await Promise.all((data ?? []).map((a) => notify(a.id, n)));
}
