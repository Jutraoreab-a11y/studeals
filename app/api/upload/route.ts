import { NextResponse } from "next/server";
import { jsonError, member, SLOW_DOWN, tooMany } from "@/lib/api";
import { MAX_FILE_BYTES } from "@/lib/listings";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Type réel lu dans les premiers octets : le nom et le type annoncés par le navigateur ne comptent pas. */
function sniff(b: Uint8Array): { ext: string; mime: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG" && b[4] === 0x0d && b[5] === 0x0a) return { ext: "png", mime: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

/** Envoi d'une photo (corps brut). ?pour=annonce ou ?pour=profil */
export async function POST(req: Request) {
  const { me, stop } = await member();
  if (stop) return stop;
  if (tooMany(`upload:${me.id}`, 40, 600)) return SLOW_DOWN();

  const bucket = new URL(req.url).searchParams.get("pour") === "profil" ? "avatars" : "listings";
  if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE_BYTES) return jsonError("Photo trop lourde : 5 Mo maximum.", 413);

  // Lecture par morceaux : on arrête dès que la limite est dépassée, même si la taille annoncée est fausse.
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_FILE_BYTES) { await reader.cancel(); return jsonError("Photo trop lourde : 5 Mo maximum.", 413); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(Buffer.concat(chunks));
  const type = bytes.length > 12 ? sniff(bytes) : null;
  if (!type) return jsonError("Format refusé : JPG, PNG ou WebP seulement.", 415);

  const path = `${me.id}/${crypto.randomUUID()}.${type.ext}`;
  const { error } = await supabaseAdmin.storage.from(bucket).upload(path, bytes, { contentType: type.mime, cacheControl: "31536000" });
  if (error) return jsonError("Envoi de la photo impossible. Réessaie.", 502);
  return NextResponse.json({ url: supabaseAdmin.storage.from(bucket).getPublicUrl(path).data.publicUrl });
}
