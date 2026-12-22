import { requireProfile } from "@/lib/supabase/server";
import { GigForm } from "./GigForm";

export const metadata = { title: "Demander un coup de main | FIGO" };

export default async function NewGigPage() {
  const me = await requireProfile();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Demander un coup de main</h1>
      <GigForm city={me.city ?? ""} />
    </div>
  );
}
