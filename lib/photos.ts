import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Efface des photos du stockage, uniquement celles du dossier de la personne. */
export async function deletePhotos(bucket: "listings" | "avatars", userId: string, urls: string[]) {
  const mark = `/storage/v1/object/public/${bucket}/`;
  const paths = urls.map((u) => u.split(mark)[1] ?? "").filter((p) => p.startsWith(`${userId}/`) && !p.includes(".."));
  if (paths.length) await supabaseAdmin.storage.from(bucket).remove(paths);
}
