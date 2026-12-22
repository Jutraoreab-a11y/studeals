import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, member, readBody } from "@/lib/api";
import { notify } from "@/lib/notify";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("choose"), workerId: z.string().uuid() }),
  z.object({ action: z.literal("complete") }),
  z.object({ action: z.literal("cancel") }),
]);

/** La personne qui demande choisit un volontaire, puis clôt ou annule sa demande. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { me, stop } = await member();
  if (stop) return stop;
  const id = z.string().uuid().safeParse((await params).id);
  const body = await readBody(req, Body);
  if (!body || !id.success) return jsonError("Demande invalide.");

  const { data: gig } = await supabaseAdmin
    .from("gigs").select("id, title, status, worker_id").eq("id", id.data).eq("requester_id", me.id).maybeSingle();
  if (!gig) return jsonError("Demande introuvable.", 404);

  const move = async (from: string[], values: Record<string, unknown>) => {
    const { data } = await supabaseAdmin.from("gigs").update(values).eq("id", gig.id).in("status", from).select("id");
    return !!data?.length;
  };
  const href = `/gigs/${gig.id}`;

  if (body.action === "choose") {
    const { data: app } = await supabaseAdmin
      .from("gig_applications").select("worker_id").eq("gig_id", gig.id).eq("worker_id", body.workerId).maybeSingle();
    if (!app) return jsonError("Cette personne n'est plus volontaire.", 409);
    if (!(await move(["open"], { status: "in_progress", worker_id: body.workerId }))) return jsonError("Demande déjà attribuée.", 409);
    await notify(body.workerId, { kind: "gig_assigned", title: `Tu as été choisi·e : ${gig.title}`, href });
  } else if (body.action === "complete") {
    if (!(await move(["in_progress"], { status: "completed" }))) return jsonError("Cette demande n'est pas en cours.", 409);
  } else {
    if (!(await move(["open", "in_progress"], { status: "cancelled" }))) return jsonError("Cette demande est déjà close.", 409);
    if (gig.worker_id) await notify(gig.worker_id, { kind: "gig_cancelled", title: `Demande annulée : ${gig.title}`, href });
  }
  return NextResponse.json({ ok: true });
}
