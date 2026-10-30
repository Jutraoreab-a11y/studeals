import { NextResponse } from "next/server";
import { getSessionUser, isDemoSession } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LEGAL_VERSION } from "@/lib/legal";
import { jsonError, demoBlocked } from "@/lib/api";

/** Trace horodatée de l'acceptation des CGU (preuve du consentement). */
export async function POST() {
  const session = await getSessionUser({ allowDemo: false });
  if (!session && (await isDemoSession())) return demoBlocked();
  if (!session) return jsonError("Connecte-toi.", 401);
  await supabaseAdmin
    .from("users")
    .update({ legal_accepted_at: new Date().toISOString(), legal_version: LEGAL_VERSION })
    .eq("id", session.profile.id);
  return NextResponse.json({ ok: true });
}
