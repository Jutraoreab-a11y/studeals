import { redirect } from "next/navigation";
import { PaperForm } from "@/components/teach/PaperForm";
import { requireProfile } from "@/lib/supabase/server";
import { years } from "@/lib/teach/commun";
import { teachAccess } from "@/lib/teach/serveur";

export const metadata = { title: "Ajouter une annale | FIGO Teach" };
export default async function NewPaperPage() {
  if (!(await teachAccess(await requireProfile())).on) redirect("/teach");
  return <div className="max-w-3xl"><h1 className="font-display mb-6 text-4xl font-extrabold">Ajouter une annale</h1><PaperForm years={years()} /></div>;
}
