import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { GradeSchema, type Attempt } from "./commun";
import { SYSTEM, consigne } from "./consigne";

/** Le correcteur a refusé de lire la copie : inutile de réessayer. */
export class GradeRefused extends Error {}

/** Correction par l'API Claude, payée avec les jetons de FIGO (environ 0,60 $ au plus pour 24 pages). */
export async function gradeWithTokens(a: Attempt, pages: Buffer[]): Promise<unknown> {
  const client = new Anthropic({ timeout: 10 * 60_000, maxRetries: 2 }); // clé : ANTHROPIC_API_KEY
  const message = await client.beta.messages.stream({
    model: "claude-opus-5-6",
    max_tokens: 24_000,
    thinking: { type: "adaptive" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    output_config: { effort: "medium", format: zodOutputFormat(GradeSchema) },
    messages: [{
      role: "user",
      content: [
        ...pages.flatMap((p, i) => [
          { type: "text" as const, text: `Page ${i + 1}` },
          { type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: p.toString("base64") } },
        ]),
        { type: "text", text: consigne(a) },
      ],
    }],
  }).finalMessage();
  if (message.stop_reason === "refusal") throw new GradeRefused("copie refusée");
  if (message.stop_reason !== "end_turn") throw new Error(`réponse inutilisable (${message.stop_reason})`);
  const last = message.content.filter((b) => b.type === "text").pop();
  return JSON.parse(last?.text ?? "null");
}
