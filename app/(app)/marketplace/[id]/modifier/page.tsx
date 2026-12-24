import { notFound } from "next/navigation";
import { anyLabels } from "@/lib/colis";
import { ListingForm } from "@/components/ListingForm";
import { isId } from "@/lib/listings";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Listing } from "@/types/database";

export const metadata = { title: "Modifier mon annonce | FIGO" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  if (!isId(id)) notFound();
  const { data } = await (await createClient()).from("listings").select("*").eq("id", id).eq("seller_id", me.id).maybeSingle();
  if (!data || data.status === "removed") notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Modifier mon annonce</h1>
      <ListingForm labels={anyLabels()} listing={data as Listing} />
    </div>
  );
}
