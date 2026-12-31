import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import type { UserProfile } from "@/types/database";
import { canPay, paymentsOpen } from "@/lib/stripe";
import { cleanGrade, type Attempt } from "./commun";
import { gradeWithTokens, GradeRefused } from "./jetons";

export const BUCKET = "copies";
export type Engine = "claude" | "tokens";
const MAX_TRIES = 3;

// ---------- Réglages (table app_config, lisible par le serveur seul) ----------
async function config(key: string) {
  const { data, error } = await db.from("app_config").select("value").eq("key", key).maybeSingle();
  if (error) throw new Error(`réglage ${key} : ${error.message}`);
  return (data?.value as string | undefined) ?? null;
}
async function setConfig(key: string, value: string) {
  const { error } = await db.from("app_config").upsert({ key, value });
  if (error) throw new Error(`réglage ${key} : ${error.message}`);
}
export const tokensReady = () => !!process.env.ANTHROPIC_API_KEY;
/** Par défaut, rien n'est dépensé : les copies attendent une conversation Claude. */
export const engine = async (): Promise<Engine> => ((await config("teach_engine")) === "tokens" ? "tokens" : "claude");
/** Un client payant ne doit pas attendre une conversation : l'abonnement ouvre au public avec la correction automatique. */
export const teachOpen = async () => paymentsOpen() && tokensReady() && (await engine()) === "tokens";
export const canSubscribe = async (me: { pay_test: boolean }) => (me.pay_test && canPay(me)) || teachOpen();
export const setEngine = (e: Engine) => setConfig("teach_engine", e);

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
/** Nouvelle clé de connexion pour Claude. Seule son empreinte est gardée, et l'ancienne cesse de marcher. */
export async function newClaudeKey() {
  const key = `figo_${randomBytes(32).toString("base64url")}`;
  await setConfig("teach_claude_key", sha(key));
  return key;
}
export async function validClaudeKey(key: string) {
  if (!/^figo_[\w-]{43}$/.test(key)) return false;
  const saved = await config("teach_claude_key");
  return !!saved && timingSafeEqual(Buffer.from(sha(key)), Buffer.from(saved));
}
export const claudeSeen = () => setConfig("teach_claude_seen", new Date().toISOString());
export async function claudeState() {
  const [key, seen] = await Promise.all([config("teach_claude_key"), config("teach_claude_seen")]);
  return { hasKey: !!key, seen };
}

// ---------- Audit ----------
/** Trace dans le journal interne. La clé empêche d'écrire deux fois le même événement. */
export async function audit(action: string, user: string, key: string, actor = "membre", reason?: string, request = key) {
  const { error } = await db.from("internal_audit_logs").insert({ actor, request_id: request, idempotency_key: key, action, user_id: user, reason: reason ?? null });
  if (error && error.code !== "23505") throw new Error(`audit ${action} : ${error.message}`);
}

// ---------- Accès ----------
export type Sub = {
  user_id: string; stripe_customer_id: string | null; stripe_subscription_id: string | null; session_id: string | null; status: string;
  current_period_end: string | null; cancel_at_period_end: boolean; is_test: boolean;
};
export async function subscription(userId: string) {
  const { data, error } = await db.from("internal_teach_subscriptions").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`abonnement : ${error.message}`);
  return data as Sub | null;
}
/** Un paiement en retard garde l'accès jusqu'à la fin de la période déjà payée. */
export const subActive = (s: Sub | null) => !!s && (s.status === "active" || s.status === "trialing"
  || (s.status === "past_due" && !!s.current_period_end && new Date(s.current_period_end) > new Date()));
export async function teachAccess(me: Pick<UserProfile, "id" | "is_admin">) {
  const sub = await subscription(me.id);
  return { sub, on: me.is_admin || subActive(sub) };
}
export async function used(userId: string) {
  const { data, error } = await db.rpc("teach_used", { p_user: userId });
  if (error) throw new Error(`compteur : ${error.message}`);
  return Number(data);
}

// ---------- Copies ----------
export async function pageBytes(path: string) {
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error || !data) throw new Error("page illisible dans le stockage");
  return Buffer.from(await data.arrayBuffer());
}
export async function claim(by: Engine, id?: string) {
  const { data, error } = await db.rpc("teach_claim", { p_engine: by, p_id: id ?? null });
  if (error) throw new Error(`file des copies : ${error.message}`);
  return ((data ?? []) as Attempt[])[0] ?? null;
}
export async function attemptInProgress(id: string) {
  const { data } = await db.from("teach_attempts").select("*").eq("id", id).eq("status", "running").eq("engine", "claude").maybeSingle();
  return data as Attempt | null;
}

/** Enregistre une correction. Renvoie faux si le résultat est incohérent ou si la copie n'attend plus. */
export async function finish(id: string, by: Engine, raw: unknown) {
  const g = cleanGrade(raw);
  if (!g) return false;
  const { data, error } = await db.from("teach_attempts").update({
    status: "done", score_estimate: g.score_estimate, score_min: g.score_min, score_max: g.score_max, jury_feedback: g.jury_feedback,
    improvements_json: g.improvements, criteria_json: g.criteria_breakdown, error: null, graded_at: new Date().toISOString(),
  }).eq("id", id).eq("status", "running").eq("engine", by).select("user_id, ue_code").maybeSingle();
  if (error) throw new Error(`correction ${id} : ${error.message}`);
  if (!data) return false;
  await audit("teach.note", data.user_id, `${id}:note`, by === "claude" ? "conversation-claude" : "jetons-figo", undefined, id);
  await db.from("notifications").insert({ user_id: data.user_id, kind: "teach", title: `Ta copie de ${data.ue_code} est corrigée.`, href: `/teach/corrections/${id}` });
  revalidatePath("/teach", "layout");
  return true;
}

/** Échec définitif : la correction est rendue au membre, il peut renvoyer sa copie. */
export async function fail(a: Pick<Attempt, "id" | "user_id">, message: string) {
  const { data } = await db.from("teach_attempts").update({ status: "failed", error: message }).eq("id", a.id).in("status", ["queued", "running"]).select("id").maybeSingle();
  if (data) await audit("teach.echec", a.user_id, `${a.id}:echec`, "figo", message, a.id);
}

/** Corrige avec les jetons de FIGO, si ce mode est choisi. Une panne passagère est retentée par la tâche planifiée. */
export async function runTokens(id?: string) {
  if ((await engine()) !== "tokens" || !tokensReady()) return false;
  const a = await claim("tokens", id);
  if (!a) return false;
  try {
    const pages = await Promise.all(a.file_paths.map(pageBytes));
    if (!(await finish(a.id, "tokens", await gradeWithTokens(a, pages)))) throw new Error("résultat incohérent");
  } catch (e) {
    console.error("[teach]", a.id, (e as Error).message);
    if (e instanceof GradeRefused) await fail(a, "Cette copie n'a pas pu être corrigée. Vérifie que les photos montrent bien ta copie.");
    else if (a.tries >= MAX_TRIES) await fail(a, "La correction n'a pas abouti. Elle ne compte pas dans ton mois : tu peux renvoyer ta copie.");
    else await db.from("teach_attempts").update({ status: "queued" }).eq("id", a.id).eq("status", "running");
  }
  return true;
}

export async function removeFiles(paths: string[]) {
  if (!paths.length) return;
  const { error } = await db.storage.from(BUCKET).remove(paths);
  if (error) throw new Error(`effacement des pages : ${error.message}`);
  await db.from("teach_files").delete().in("path", paths);
}

/** Tâche planifiée : copies en attente (mode jetons) et pages envoyées sans copie. */
export async function runTeachQueue() {
  let graded = 0;
  while (graded < 5 && (await runTokens())) graded++;
  const { data } = await db.from("teach_files").select("path").is("attempt_id", null).lt("created_at", new Date(Date.now() - 86_400_000).toISOString()).limit(200);
  await removeFiles((data ?? []).map((f) => f.path as string));
  return { copies: graded, pages_effacees: data?.length ?? 0 };
}
