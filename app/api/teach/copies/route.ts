import { NextResponse } from "next/server";
import { jsonError, SLOW_DOWN, tooMany } from "@/lib/api";
import { MAX_FILE_BYTES } from "@/lib/listings";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { teachMember } from "@/lib/teach/porte";
import { BUCKET } from "@/lib/teach/serveur";

/** Envoi d'une page de copie (JPG, corps brut). Le fichier reste privé : aucune adresse publique. */
export async function POST(req: Request) {
  const { me, stop } = await teachMember();
  if (stop) return stop;
  if (tooMany(`teach-page:${me.id}`, 150, 3600)) return SLOW_DOWN();
  const heavy = () => jsonError("Page trop lourde : 5 Mo maximum.", 413);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE_BYTES) return heavy();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_FILE_BYTES) { await reader.cancel(); return heavy(); }
    chunks.push(value);
  }
  const b = Buffer.concat(chunks);
  // Type réel lu dans le fichier. Le navigateur a déjà converti photos et PDF en JPG.
  if (b.length < 1000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return jsonError("Format refusé.", 415);
  const path = `${me.id}/${crypto.randomUUID()}.jpg`;
  const { error: tracked } = await db.from("teach_files").insert({ path, user_id: me.id });
  if (tracked) return jsonError("Envoi de la page impossible. Réessaie.", 502);
  const { error } = await db.storage.from(BUCKET).upload(path, new Uint8Array(b), { contentType: "image/jpeg", cacheControl: "0" });
  if (error) { await db.from("teach_files").delete().eq("path", path); return jsonError("Envoi de la page impossible. Réessaie.", 502); }
  return NextResponse.json({ path });
}
