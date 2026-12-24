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

/** Étapes d'une commande : notification et e-mail. */
export async function notifyOrder(userId: string, n: Notice & { subject: string }) {
  await notify(userId, n);
  await sendMail(userId, n.subject, `${n.title}\n\nVoir la commande : ${process.env.NEXT_PUBLIC_APP_URL ?? ""}${n.href ?? "/commandes"}`);
}

/** E-mail à un membre. Une panne ne bloque jamais l'action en cours : renvoie false. */
export async function sendMail(userId: string, subject: string, text: string): Promise<boolean> {
  try {
    const { data } = await supabaseAdmin.from("users").select("email, display_name, deleted_at").eq("id", userId).maybeSingle();
    if (!data?.email || data.deleted_at) return false;
    const api = new URL(SUPABASE_URL);
    const project = api.pathname.split("/").filter(Boolean).pop();
    const res = await fetch(`${api.origin}/messages/v1/${project}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_SERVICE_ROLE_KEY || "" },
      body: JSON.stringify({
        channel: "email", to: data.email, from_name: "FIGO", subject,
        body: `Salut ${data.display_name || ""}`.trim() + `,\n\n${text}\n\nFIGO`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[email]", res.status);
    return res.ok;
  } catch (e) {
    console.error("[email]", (e as Error).name);
    return false;
  }
}
