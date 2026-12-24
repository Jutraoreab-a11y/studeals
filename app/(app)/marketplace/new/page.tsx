import { anyLabels } from "@/lib/colis";
import { ListingForm } from "@/components/ListingForm";
import { requireProfile } from "@/lib/supabase/server";

export const metadata = { title: "Publier une annonce | FIGO" };

export default async function NewListingPage() {
  const me = await requireProfile();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Publier une annonce</h1>
      <ListingForm labels={anyLabels()} city={me.city ?? ""} />
    </div>
  );
}
