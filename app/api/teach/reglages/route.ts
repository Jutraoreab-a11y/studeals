import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { jsonError, readBody } from "@/lib/api";
import { appUrl } from "@/lib/stripe";
import { audit, newClaudeKey, runTeachQueue, setEngine, tokensReady } from "@/lib/teach/serveur";

const Body = z.union([z.object({ engine: z.enum(["claude", "tokens"]) }).strict(), z.object({ newKey: z.literal(true) }).strict()]);

/** Choix du correcteur et clé de connexion de Claude : administrateur seulement. */
export async function POST(req: Request) {
  const me = await requireAdmin();
  if (!me) return jsonError("Réservé à l'administrateur.", 403);
  const b = await readBody(req, Body);
  if (!b) return jsonError("Demande invalide.");
  if ("engine" in b) {
    if (b.engine === "tokens" && !tokensReady()) return jsonError("Ajoute d'abord la clé ANTHROPIC_API_KEY dans FAUCONDEV, FIGO, Variables.", 409);
    await setEngine(b.engine);
    await audit(`teach.correcteur.${b.engine}`, me.id, `correcteur:${Date.now()}`, "admin");
    if (b.engine === "tokens") after(() => runTeachQueue().catch((e) => console.error("[teach]", (e as Error).message)));
    return NextResponse.json({ ok: true });
  }
  const key = await newClaudeKey();
  await audit("teach.cle.claude", me.id, `cle:${Date.now()}`, "admin");
  return NextResponse.json({ url: `${appUrl()}/api/teach/mcp?key=${key}` });
}
