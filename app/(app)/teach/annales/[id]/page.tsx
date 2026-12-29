import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { PaperForm } from "@/components/teach/PaperForm";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { years, type Paper } from "@/lib/teach/commun";
import { teachAccess } from "@/lib/teach/serveur";

export const metadata = { title: "Modifier une annale | FIGO Teach" };
export default async function PaperPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireProfile();
  if (!(await teachAccess(me)).on) redirect("/teach");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { data } = await (await createClient()).from("teach_past_papers").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <div className="max-w-3xl"><h1 className="font-display mb-6 text-4xl font-extrabold">Modifier l&apos;annale</h1><PaperForm key={data.version} paper={data as Paper} years={years()} /></div>;
}
