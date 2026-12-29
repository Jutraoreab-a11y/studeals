"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/espace", label: "Accueil", match: ["/espace", "/account", "/commandes", "/settings", "/admin"] },
  { href: "/marketplace", label: "Trouvailles", match: ["/marketplace"] },
  { href: "/gigs", label: "Coups de main", match: ["/gigs"] },
  { href: "/nightlife", label: "Ce soir", match: ["/nightlife"] },
  { href: "/teach", label: "Teach", match: ["/teach"] },
];

export function BottomNav() {
  const path = usePathname();
  if (/^\/messages\/./.test(path)) return null; // la conversation occupe tout l'écran
  return (
    <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {ITEMS.map((i) => {
          const active = i.match.some((m) => path.startsWith(m));
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? "page" : undefined}
                className={`flex h-15 items-center justify-center border-t-[3px] text-center text-[13px] font-semibold leading-tight ${active ? "border-sticker" : "border-transparent text-ink-soft"}`}>{i.label}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
