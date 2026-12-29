import { z } from "zod";

/** Règles de Teach partagées par les écrans et le serveur. */
export const TEACH_PRICE = 5.99;
export const TEACH_QUOTA = 10; // corrections par mois
export const MAX_PAGES = 12;
export const MAX_PAPERS = 200;
export const NOTICE = "Estimation hors barème officiel / jurisprudence non vérifiée";

export const UES: { group: string; items: [code: string, label: string][] }[] = [
  { group: "DCG", items: [
    ["DCG UE 1", "Fondamentaux du droit"], ["DCG UE 2", "Droit des sociétés et des groupements d'affaires"], ["DCG UE 3", "Droit social"],
    ["DCG UE 4", "Droit fiscal"], ["DCG UE 5", "Économie contemporaine"], ["DCG UE 6", "Finance d'entreprise"], ["DCG UE 7", "Management"],
    ["DCG UE 8", "Systèmes d'information de gestion"], ["DCG UE 9", "Comptabilité"], ["DCG UE 10", "Comptabilité approfondie"],
    ["DCG UE 11", "Contrôle de gestion"], ["DCG UE 12", "Anglais des affaires"], ["DCG UE 13", "Communication professionnelle"]] },
  { group: "DSCG", items: [
    ["DSCG UE 1", "Gestion juridique, fiscale et sociale"], ["DSCG UE 2", "Finance"], ["DSCG UE 3", "Management et contrôle de gestion"],
    ["DSCG UE 4", "Comptabilité et audit"], ["DSCG UE 5", "Management des systèmes d'information"], ["DSCG UE 6", "Anglais des affaires"], ["DSCG UE 7", "Mémoire professionnel"]] },
];
const LABELS = new Map(UES.flatMap((g) => g.items));
export const ueLabel = (code: string) => (LABELS.has(code) ? `${code}, ${LABELS.get(code)}` : code);

/** Les sept dernières sessions. Celle de l'année en cours compte à partir de juin, une fois l'épreuve passée. */
export const years = (now = new Date()) => {
  const last = now.getFullYear() - (now.getMonth() >= 5 ? 0 : 1);
  return Array.from({ length: 7 }, (_, n) => last - n);
};

const text = (max: number) => z.string().trim().max(max);
export const UeCode = z.string().trim().min(2).max(40).regex(/^[\p{L}\p{N} .,'’&()/+-]+$/u);
export const RubricLine = z.object({ label: text(200).min(1), points: z.number().min(0).max(100) }).strict();
export const PaperBody = z.object({
  ue_code: UeCode, year: z.number().int(), title: text(120).min(2),
  subject_text: text(40_000), rubric_json: z.array(RubricLine).max(40), answer_key_text: text(60_000), pitfalls_text: text(10_000),
}).strict();
export type PaperInput = z.infer<typeof PaperBody>;
export type Paper = PaperInput & { id: string; version: number; updated_at: string };

/** Résultat attendu d'un correcteur, quel qu'il soit. */
export const GradeSchema = z.object({
  score_estimate: z.number().describe("Note estimée sur 20"),
  score_min: z.number().describe("Bas de la fourchette, sur 20"),
  score_max: z.number().describe("Haut de la fourchette, sur 20"),
  jury_feedback: z.string().describe("Appréciation de jury, 2 à 5 phrases, en français"),
  criteria_breakdown: z.array(z.object({
    label: z.string().describe("Critère, par exemple méthode ou syllogisme, calculs, conclusion"),
    score: z.number().describe("Points obtenus"), max: z.number().describe("Points possibles"), comment: z.string().describe("Une ou deux phrases"),
  })).describe("De 2 à 10 critères dont les points possibles totalisent 20"),
  improvements: z.array(z.object({
    title: z.string(), impact: z.string().describe("Gain attendu, par exemple : environ 1,5 point"), action: z.string().describe("Une action concrète à faire"),
  })).describe("De 1 à 6 axes, du plus rentable au moins rentable"),
});
export type Grade = z.infer<typeof GradeSchema>;

const round = (n: number) => Math.round(n * 4) / 4; // au quart de point, comme un jury
/** Refuse un résultat incohérent. La fourchette est toujours remplie et contient la note. */
export function cleanGrade(raw: unknown): Grade | null {
  const p = GradeSchema.safeParse(raw);
  if (!p.success) return null;
  const g = p.data;
  const scores = [g.score_estimate, g.score_min, g.score_max];
  if (scores.some((n) => !Number.isFinite(n) || n < 0 || n > 20)) return null;
  if (g.score_min > g.score_estimate || g.score_estimate > g.score_max) return null;
  const c = g.criteria_breakdown.slice(0, 12), i = g.improvements.slice(0, 8);
  if (!g.jury_feedback.trim() || !c.length || !i.length || c.some((x) => x.max <= 0 || x.score < 0 || x.score > x.max)) return null;
  const est = round(g.score_estimate);
  // Une note sans marge d'erreur serait trompeuse : au moins un point de chaque côté.
  const cut = (s: string, n: number) => s.trim().slice(0, n);
  return {
    score_estimate: est, score_min: Math.max(0, Math.min(round(g.score_min), est - 1)), score_max: Math.min(20, Math.max(round(g.score_max), est + 1)),
    jury_feedback: cut(g.jury_feedback, 3000),
    criteria_breakdown: c.map((x) => ({ label: cut(x.label, 120), score: x.score, max: x.max, comment: cut(x.comment, 600) })),
    improvements: i.map((x) => ({ title: cut(x.title, 160), impact: cut(x.impact, 200), action: cut(x.action, 800) })),
  };
}

export type Snapshot = { title: string; version: number; subject: string; rubric: { label: string; points: number }[]; answer_key: string; pitfalls: string };
export type AttemptStatus = "queued" | "running" | "done" | "failed";
export type Attempt = {
  id: string; user_id: string; past_paper_id: string | null; paper_snapshot: Snapshot | null; ue_code: string; year: number; duration_minutes: number | null;
  file_paths: string[]; status: AttemptStatus; engine: "claude" | "tokens" | null; score_estimate: number | null; score_min: number | null; score_max: number | null;
  jury_feedback: string | null; improvements_json: Grade["improvements"]; criteria_json: Grade["criteria_breakdown"]; error: string | null; tries: number; created_at: string; graded_at: string | null;
};
export const note = (n: number | string | null) => (n === null ? "" : Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 }));
