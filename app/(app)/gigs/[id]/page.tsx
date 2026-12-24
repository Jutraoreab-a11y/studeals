import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { OfferBox } from "@/components/OfferBox";
import { PayButton } from "@/components/orders/PayButton";
import { ReportButton } from "@/components/ReportButton";
import { euros, gigCategoryLabel, timeAgo } from "@/lib/format";
import { isId } from "@/lib/listings";
import { canTest } from "@/lib/essai";
import { isAgreed, isPayTester } from "@/lib/offers";
import { SELLER_PERCENT, sellerNet } from "@/lib/pricing";
import { canPay, paymentsOpen } from "@/lib/stripe";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Gig, Offer } from "@/types/database";
import { ApplyButton } from "./ApplyButton";
import { GigAction } from "./GigActions";

type Person = { id: string; display_name: string | null; avatar_url: string | null };

export default async function GigPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  if (!isId(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("gigs").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const gig = data as Gig;
  const mine = gig.requester_id === me.id;
  if (gig.status === "cancelled" && !mine && gig.worker_id !== me.id) notFound();

  const { data: apps } = await supabase.from("gig_applications").select("worker_id, note").eq("gig_id", gig.id);
  const ids = [...new Set([gig.requester_id, ...(gig.worker_id ? [gig.worker_id] : []), ...(apps ?? []).map((a) => a.worker_id as string)])];
  const { data: people } = await supabase.from("public_profiles").select("id, display_name, avatar_url").in("id", ids);
  const person = (pid: string) => (people as Person[] | null)?.find((p) => p.id === pid);
  const nameOf = (pid: string) => person(pid)?.display_name || "Membre FIGO";

  const { data: order } = ["in_progress", "completed"].includes(gig.status) && (mine || gig.worker_id === me.id)
    ? await supabase.from("transactions").select("id").eq("reference_id", gig.id).in("status", ["held", "disputed", "released"]).order("created_at", { ascending: false }).limit(1).maybeSingle() : { data: null };

  const { data: talks } = gig.status === "open" ? await supabase.from("offers").select("*").eq("gig_id", gig.id) : { data: null };
  const offerOf = (pid: string) => ((talks ?? []) as Offer[]).find((o) => o.member_id === pid) ?? null;
  const priceFor = (pid: string) => { const o = offerOf(pid); return isAgreed(o) ? Number(o!.amount) : Number(gig.reward_amount); };
  const testers = mine && canPay(me) && !paymentsOpen() ? new Set((await Promise.all((apps ?? []).map(async (a) => ((await isPayTester(a.worker_id)) ? (a.worker_id as string) : "")))).filter(Boolean)) : null;

  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-ink-soft">{gig.is_sos && <b className="text-signal">Urgent, </b>}{gigCategoryLabel(gig.category)}, {gig.city}, {timeAgo(gig.created_at)}</p>
        <h1 className="font-display mt-1 break-words text-4xl font-extrabold leading-tight">{gig.title}</h1>
        <p className="mt-4 inline-block rounded-xl bg-sticker px-4 py-1.5 font-display text-3xl font-extrabold">{euros(gig.reward_amount)}</p>
      </div>
      {gig.description && <p className="whitespace-pre-line break-words">{gig.description}</p>}
      <p className="rounded-2xl border-2 border-line p-4 text-sm">Le paiement se fait sur FIGO : l&apos;argent est bloqué, puis versé une fois le service rendu.</p>

      {mine ? (
        gig.status === "completed" ? <p className="card font-semibold">Demande terminée.</p>
        : gig.status === "cancelled" ? <p className="card font-semibold">Demande annulée.</p>
        : gig.status === "in_progress" ? (
          <div className="card space-y-3">
            <p>Tu as choisi <b>{nameOf(gig.worker_id!)}</b>.</p>
            {order && <Link href={`/commandes/${order.id}`} className="btn btn-main w-full">Voir la commande</Link>}
          </div>
        ) : (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold">Volontaires</h2>
            {!apps?.length && <p className="card text-ink-soft">Personne pour l&apos;instant. Les volontaires apparaîtront ici.</p>}
            {apps?.map((a) => (
              <div key={a.worker_id} className="card space-y-3">
                <p className="flex items-center gap-3 font-semibold"><Avatar name={nameOf(a.worker_id)} url={person(a.worker_id)?.avatar_url ?? null} />{nameOf(a.worker_id)}</p>
                {a.note && <p className="break-words">{a.note}</p>}
                {offerOf(a.worker_id) && <OfferBox key={offerOf(a.worker_id)!.updated_at} me={me.id} offer={offerOf(a.worker_id)} agreed={isAgreed(offerOf(a.worker_id))} paysMe who={nameOf(a.worker_id)} />}
                <Link href={`/messages/${a.worker_id}?gig=${gig.id}`} className="btn btn-line w-full">Écrire</Link>
                <PayButton target={{ gigId: gig.id, workerId: a.worker_id }} price={priceFor(a.worker_id)} open={canPay(me) && (!testers || testers.has(a.worker_id))} testable={canTest(me)} label="Choisir" />
              </div>
            ))}
            <GigAction gigId={gig.id} body={{ action: "cancel" }} label="Annuler ma demande" confirm="Oui, annuler" done="Demande annulée." />
          </section>
        )
      ) : (
        <>
          <p className="flex items-center gap-3"><Avatar name={nameOf(gig.requester_id)} url={person(gig.requester_id)?.avatar_url ?? null} />Demandé par <b>{nameOf(gig.requester_id)}</b></p>
          {gig.status === "open" ? <ApplyButton gigId={gig.id} userId={me.id} applied={!!apps?.some((a) => a.worker_id === me.id)} />
            : <p className="card font-semibold">{gig.status === "cancelled" ? "Cette demande a été annulée." : gig.worker_id === me.id ? "Tu as été choisi pour cette demande." : "Cette demande a déjà trouvé quelqu'un."}</p>}
          {gig.status === "open" && <>
            <p className="text-sm text-ink-soft">Tu recevrais {euros(sellerNet(priceFor(me.id)))}, après {SELLER_PERCENT} % de commission FIGO.</p>
            <OfferBox key={offerOf(me.id)?.updated_at ?? "0"} me={me.id} offer={offerOf(me.id)} agreed={isAgreed(offerOf(me.id))} target={{ gigId: gig.id }} paysMe={false} who={nameOf(gig.requester_id)} />
          </>}
          {order && <Link href={`/commandes/${order.id}`} className="btn btn-main w-full">Voir la commande</Link>}
          <Link href={`/messages/${gig.requester_id}?gig=${gig.id}`} className="btn btn-line w-full">Écrire à cette personne</Link>
          <ReportButton targetType="gig" targetId={gig.id} label="Signaler la demande" />
        </>
      )}
    </article>
  );
}
