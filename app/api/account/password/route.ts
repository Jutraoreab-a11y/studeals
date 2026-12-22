import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PASSWORD_RULE } from "@/lib/profile";
import { jsonError, member, readBody, SLOW_DOWN, tooMany } from "@/lib/api";

const Body = z.object({
  current: z.string().max(72).optional(),
  next: z.string().regex(PASSWORD_RULE),
});

/**
 * Crée ou change le mot de passe.
 * S'il en existe déjà un, l'ancien est vérifié côté serveur avant tout changement.
 */
export async function POST(req: Request) {
  const { me: profile, stop } = await member();
  if (stop) return stop;
  if (tooMany(`password:${profile.id}`, 8, 900)) return SLOW_DOWN();
  const body = await readBody(req, Body);
  if (!body) return jsonError("8 caractères minimum, dont au moins un chiffre.");
  const { current, next } = body;

  const supabase = await createClient();
  // Mot de passe oublié : une connexion par code de moins de 15 minutes dispense de l'ancien.
  const token = (await supabase.auth.getSession()).data.session?.access_token ?? "";
  const claims = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString() || "{}");
  const byCode = !!(claims.amr as { method: string; timestamp: number }[] | undefined)
    ?.some((a) => a.method === "otp" && Date.now() / 1000 - a.timestamp < 900);

  if (profile.password_set_at && !byCode) {
    if (!current) return jsonError("Entre ton mot de passe actuel.");
    if (!profile.email) return jsonError("Ajoute d'abord un email.");
    // Client jetable : vérifie l'ancien mot de passe sans toucher à la session du navigateur.
    const probe = createPlainClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await probe.auth.signInWithPassword({ email: profile.email, password: current });
    if (error) return jsonError("Mot de passe actuel incorrect.", 400);
    await probe.auth.signOut({ scope: "local" }); // ferme uniquement la session de vérification
  }

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    if (error.message.toLowerCase().includes("same")) return jsonError("Choisis un mot de passe différent de l'actuel.");
    return jsonError("Enregistrement impossible. Reconnecte-toi puis réessaie.", 400);
  }

  await supabaseAdmin.from("users").update({ password_set_at: new Date().toISOString() }).eq("id", profile.id);
  return NextResponse.json({ ok: true });
}
