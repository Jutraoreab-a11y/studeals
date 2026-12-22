import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { displayName } from "@/lib/profile";
import { createClient, requireProfile } from "@/lib/supabase/server";

/** Espace client : en-tête et navigation propres, réservé aux personnes connectées. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireProfile();
  const supabase = await createClient();
  const { count } = await supabase
    .from("messages").select("id", { count: "exact", head: true }).eq("recipient_id", me.id).is("read_at", null);
  return (
    <>
      <Header user={{ name: displayName(me), email: me.email, avatarUrl: me.avatar_url, isAdmin: me.is_admin, unread: count ?? 0 }} />
      {me.is_banned && (
        <p role="alert" className="bg-signal px-4 py-3 text-center font-semibold">Ton compte est suspendu : tu peux lire, mais plus publier ni écrire.</p>
      )}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-16 md:pt-10">{children}</main>
      <BottomNav />
    </>
  );
}
