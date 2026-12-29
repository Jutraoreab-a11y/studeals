import "server-only";
import { jsonError, member } from "@/lib/api";
import { teachAccess } from "./serveur";

/** Membre abonné à Teach, ou la réponse d'erreur à renvoyer. */
export async function teachMember() {
  const m = await member();
  if (m.stop) return m;
  if (!(await teachAccess(m.me)).on) return { stop: jsonError("Teach est réservé aux abonnés.", 402) };
  return m;
}
