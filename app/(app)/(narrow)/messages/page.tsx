import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/format";
import { createClient, requireProfile } from "@/lib/supabase/server";

export const metadata = { title: "Messages | FIGO" };

export default async function InboxPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_conversations");
  const convs = (data ?? []) as { other_id: string; last_body: string; last_at: string; unread: number }[];
  const { data: people } = convs.length
    ? await supabase.from("public_profiles").select("id, display_name, avatar_url").in("id", convs.map((c) => c.other_id))
    : { data: [] };

  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">Messages</h1>
      {!convs.length ? (
        <div className="card mt-6"><p className="font-semibold">Aucune conversation.</p><p className="mt-1 text-ink-soft">Écris à quelqu&apos;un depuis son annonce, la discussion s&apos;affichera ici.</p></div>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-3xl bg-white">
          {convs.map((c) => {
            const p = people?.find((x) => x.id === c.other_id);
            const name = p ? p.display_name || "Membre FIGO" : "Compte supprimé";
            return (
              <li key={c.other_id}>
                <Link href={`/messages/${c.other_id}`} className="flex items-center gap-4 p-4">
                  <Avatar name={name} url={p?.avatar_url ?? null} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-3"><b className="truncate">{name}</b><span className="shrink-0 text-sm text-ink-soft">{timeAgo(c.last_at)}</span></span>
                    <span className={`block truncate ${Number(c.unread) ? "font-semibold" : "text-ink-soft"}`}>{c.last_body}</span>
                  </span>
                  {Number(c.unread) > 0 && <span className="rounded-full bg-signal px-2.5 py-0.5 text-sm font-bold">{c.unread}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
