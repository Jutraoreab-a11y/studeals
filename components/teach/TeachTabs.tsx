"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [["/teach", "Suivi"], ["/teach/annales", "Annales"], ["/teach/nouvelle", "Nouvelle correction"]] as const;

export function TeachTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Teach" className="mb-6 flex flex-wrap gap-2 md:mb-8">
      {TABS.map(([href, label]) => {
        const on = href === "/teach" ? path === href || path.startsWith("/teach/corrections") : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 font-semibold ${on ? "bg-sticker" : "bg-white"}`}>{label}</Link>;
      })}
    </nav>
  );
}
