"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { logout } from "@/lib/auth-client";
import { CATEGORIES, norm } from "@/lib/listings";
import type { HeaderUser } from "@/lib/profile";

const NAV = [["/marketplace", "Trouvailles"], ["/gigs", "Coups de main"], ["/nightlife", "Ce soir"], ["/teach", "Teach"]] as const;

export function Header({ user }: { user: HeaderUser }) {
  const [menu, setMenu] = useState<"cat" | "account" | null>(null);
  const [find, setFind] = useState("");
  const [leaving, setLeaving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useEffect(() => setMenu(null), [path]);
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(null); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menu]);

  const close = () => setMenu(null);
  const toggle = (m: "cat" | "account") => { setFind(""); setMenu(menu === m ? null : m); };
  const item = "flex min-h-11 w-full items-center rounded-xl px-3.5 py-2.5 text-left font-semibold hover:bg-paper";
  const panel = "absolute top-full rounded-2xl border-2 border-line bg-white p-2 shadow-2xl";

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div ref={ref} className="relative mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 md:gap-6 md:px-8">
        <Link href="/espace" className="font-display text-2xl font-extrabold tracking-tight" aria-label="FIGO, mon espace">figo</Link>

        <button onClick={() => toggle("cat")} aria-expanded={menu === "cat"} className="flex h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold">
          Catégories
          <svg aria-hidden viewBox="0 0 12 12" className="h-2.5 w-2.5"><path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
        </button>

        <nav aria-label="Navigation principale" className="hidden items-center gap-6 md:flex">
          {NAV.map(([href, label]) => {
            const active = path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`border-b-[3px] py-2 font-semibold ${active ? "border-sticker" : "border-transparent text-ink-soft hover:text-ink"}`}>{label}</Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/messages" aria-label={user.unread ? `Messages, ${user.unread} non lus` : "Messages"} className="relative grid h-11 w-11 place-items-center rounded-full bg-white">
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinejoin="round"><path d="M4 5h16v11H8l-4 4z" /></svg>
            {user.unread > 0 && <span className="absolute right-1 top-1 h-3 w-3 rounded-full bg-signal" />}
          </Link>
          <button onClick={() => toggle("account")} aria-expanded={menu === "account"} aria-label="Mon compte" className="rounded-full">
            <Avatar name={user.name} url={user.avatarUrl} size={44} />
          </button>
        </div>

        {menu === "cat" && (
          <nav aria-label="Catégories" className={`${panel} inset-x-4 grid max-h-[70dvh] grid-cols-1 overflow-auto sm:grid-cols-2 md:inset-x-8 md:grid-cols-3 lg:grid-cols-4`}>
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Chercher une catégorie" aria-label="Chercher une catégorie" autoComplete="off" className="field col-span-full mb-1" />
            <Link href="/marketplace" onClick={close} className={item}>Toutes les annonces</Link>
            {CATEGORIES.filter((c) => norm(c).includes(norm(find.trim()))).map((c) => (
              <Link key={c} href={`/marketplace?cat=${encodeURIComponent(c)}`} prefetch={false} onClick={close} className={item}>{c}</Link>
            ))}
          </nav>
        )}

        {menu === "account" && (
          <div className={`${panel} right-4 w-[min(300px,calc(100vw-32px))] md:right-8`}>
            <div className="border-b border-line px-3.5 pb-3 pt-2">
              <p className="truncate font-semibold">{user.name}</p>
              {user.email && <p className="truncate text-sm text-ink-soft">{user.email}</p>}
            </div>
            <Link href="/espace" onClick={close} className={`${item} mt-1`}>Mon espace</Link>
            <Link href="/account" onClick={close} className={item}>Mes annonces et alertes</Link>
            <Link href="/commandes" onClick={close} className={item}>Achats et ventes</Link>
            <Link href="/teach" onClick={close} className={item}>Teach, mes corrections</Link>
            <Link href="/settings" onClick={close} className={item}>Paramètres</Link>
            {user.isAdmin && <Link href="/admin" onClick={close} className={item}>Administration</Link>}
            <button disabled={leaving} onClick={() => { setLeaving(true); logout(); }} className={`${item} text-signal`}>
              {leaving ? "Déconnexion…" : "Se déconnecter"}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
