import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { ReportButton } from "@/components/ReportButton";
import { isId } from "@/lib/listings";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { Thread, type Message } from "./Thread";

export const metadata = { title: "Conversation | FIGO" };
type Query = { listing?: string; gig?: string };

export default async function ThreadPage({ params, searchParams }: { params: Promise<{ userId: string }>; searchParams: Promise<Query> }) {
  const { userId } = await params;
  const q = await searchParams;
  const me = await requireProfile();
  if (!isId(userId)) notFound();
  if (me.id === userId) redirect("/messages");
  const listing = typeof q.listing === "string" && isId(q.listing) ? q.listing : null;
  const gig = typeof q.gig === "string" && isId(q.gig) ? q.gig : null;

  const supabase = await createClient();
  const [{ data: msgs }, { data: other }, { data: about }] = await Promise.all([
    supabase.from("messages").select("id, sender_id, body, created_at")
      .or(`and(sender_id.eq.${me.id},recipient_id.eq.${userId}),and(sender_id.eq.${userId},recipient_id.eq.${me.id})`)
      .order("created_at", { ascending: false }).limit(200),
    supabase.from("public_profiles").select("display_name, avatar_url").eq("id", userId).maybeSingle(),
    listing ? supabase.from("listings").select("id, title").eq("id", listing).maybeSingle()
      : gig ? supabase.from("gigs").select("id, title").eq("id", gig).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!other && !msgs?.length) notFound();
  const name = other ? other.display_name || "Membre FIGO" : "Compte supprimé";

  return (
    <div>
      <div className="flex items-center gap-3">
        <Avatar name={name} url={other?.avatar_url ?? null} size={48} />
        <h1 className="font-display min-w-0 flex-1 truncate text-2xl font-extrabold">{name}</h1>
        <ReportButton targetType="user" targetId={userId} />
      </div>
      {about && <p className="mt-3 truncate text-ink-soft">À propos de <Link href={listing ? `/marketplace/${about.id}` : `/gigs/${about.id}`} className="underline">{about.title}</Link></p>}
      <p className="mt-3 rounded-2xl border-2 border-line p-3 text-sm">Ne paie jamais d&apos;avance : le virement se fait après réception. N&apos;envoie ni code reçu par SMS, ni photo de ta carte.</p>
      <Thread me={me.id} other={userId} initial={((msgs ?? []) as Message[]).reverse()} listingId={listing} gigId={gig} canWrite={!!other && !me.is_banned} />
    </div>
  );
}
