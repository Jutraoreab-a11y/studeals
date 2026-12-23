import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_URL } from "@/lib/supabase/config";

type Notice = { kind: string; title: string; href?: string };

/** Notification affichée dans l'espace client. */
export async function notify(userId: string, n: Notice) {
  await supabaseAdmin.from("notifications").insert({ user_id: userId, kind: n.kind, title: n.title, href: n.href ?? null });
}

export async function notifyAdmins(n: Notice) {
  const { data } = await supabaseAdmin.from("users").select("id").eq("is_admin", true);
  await Promise.all((data ?? []).map((a) => notify(a.id, n)));
}

/** Étapes d'une commande : notification et e-mail. Un e-mail en panne ne bloque jamais la commande. */
export async function notifyOrder(userId: string, n: Notice & { subject: string }) {
  await notify(userId, n);
  try {
    const { data } = await supabaseAdmin.from("users").select("email, display_name, deleted_at").eq("id", userId).maybeSingle();
    if (!data?.email || data.deleted_at) return;
    const api = new URL(SUPABASE_URL);
    const project = api.pathname.split("/").filter(Boolean).pop();
    const link = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}${n.href ?? "/commandes"}`;
    const res = await fetch(`${api.origin}/messages/v1/${project}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_SERVICE_ROLE_KEY || "" },
      body: JSON.stringify({
        channel: "email", to: data.email, from_name: "FIGO", subject: n.subject,
        body: `Salut ${data.display_name || ""}`.trim() + `,\n\n${n.title}\n\nVoir la commande : ${link}\n\nFIGO`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[email commande]", res.status);
  } catch (e) {
    console.error("[email commande]", (e as Error).name);
  }
}
