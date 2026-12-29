import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyForm } from "@/components/teach/CopyForm";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { TEACH_QUOTA, years } from "@/lib/teach/commun";
import { teachAccess, used } from "@/lib/teach/serveur";

export const metadata = { title: "Nouvelle correction | FIGO Teach" };
export default async function NewCopyPage({ searchParams }: { searchParams: Promise<{ annale?: string }> }) {
  const me = await requireProfile();
  if (!(await teachAccess(me)).on) redirect("/teach");
  const { annale } = await searchParams;
  const [n, { data }] = await Promise.all([used(me.id), (await createClient()).from("teach_past_papers").select("id, ue_code, year, title").order("title")]);
  const left = Math.max(0, TEACH_QUOTA - n);
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-extrabold">Nouvelle correction</h1>
      {left ? <><p className="mb-6 mt-2 text-ink-soft">Il te reste {left} {left > 1 ? "corrections" : "correction"} ce mois-ci.</p><CopyForm papers={data ?? []} years={years()} start={typeof annale === "string" ? annale : undefined} /></>
        : <p className="card mt-6">Tu as utilisé tes {TEACH_QUOTA} corrections du mois. Le compteur repart le 1er. En attendant, relis <Link href="/teach" className="underline">tes rapports</Link>.</p>}
    </div>
  );
}
