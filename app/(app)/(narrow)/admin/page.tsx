import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { euros, timeAgo } from "@/lib/format";
import { REPORT_REASONS } from "@/lib/legal";
import { AdminAction } from "./AdminAction";
import { DealForm } from "./DealForm";

const TABS = [
  { key: "comptes", label: "Comptes" },
  { key: "annonces", label: "Annonces" },
  { key: "litiges", label: "Commandes" },
  { key: "reports", label: "Signalements" },
  { key: "venues", label: "Bars" },
] as const;

export const metadata = { title: "Administration | FIGO", robots: { index: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; vue?: string }> }) {
  if (!(await requireAdmin())) notFound();
  const { tab = "comptes", q: rawQ, vue = "" } = await searchParams;
  const q = typeof rawQ === "string" ? rawQ.trim().slice(0, 80) : "";

  const [{ count: nReports }, { count: nApps }, { count: nDisputes }] = await Promise.all([
    supabaseAdmin.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabaseAdmin.from("venue_applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabaseAdmin.from("transactions").select("id", { count: "exact", head: true }).eq("status", "disputed"),
  ]);
  const badge: Record<string, number> = { reports: nReports ?? 0, venues: nApps ?? 0, litiges: nDisputes ?? 0 };

  return (
    <div className="pt-4">
      <h1 className="font-display text-3xl font-extrabold">Pilotage</h1>
      <nav className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === t.key ? "bg-ink text-white" : "bg-white"}`}>
            {t.label}{badge[t.key] ? ` (${badge[t.key]})` : ""}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        {tab === "comptes" && <Accounts q={q} only={vue === "bloques"} />}
        {tab === "annonces" && <Listings q={q} removed={vue === "retirees"} />}
        {tab === "litiges" && <Orders />}
        {tab === "reports" && <Reports />}
        {tab === "venues" && <Venues />}
      </div>
    </div>
  );
}

function Search({ tab, q, vue, label, toggle }: { tab: string; q: string; vue: string; label: string; toggle: { on: boolean; key: string; label: string } }) {
  return (
    <div className="mb-4 space-y-3">
      <form className="flex gap-2" role="search">
        <input type="hidden" name="tab" value={tab} />{vue && <input type="hidden" name="vue" value={vue} />}
        <input name="q" defaultValue={q} placeholder={label} aria-label={label} maxLength={80} className="min-h-11 w-full min-w-0 rounded-xl border-2 border-line bg-paper px-3" />
        <button className="btn btn-line shrink-0">Chercher</button>
      </form>
      <Link href={`/admin?tab=${tab}${toggle.on ? "" : `&vue=${toggle.key}`}`} className="inline-flex min-h-11 items-center text-sm font-semibold underline">{toggle.on ? "Tout afficher" : toggle.label}</Link>
    </div>
  );
}

const LIMIT = 100;
/** Texte cherché, sans les caractères réservés des filtres. */
const pattern = (q: string) => `%${q.replace(/[%_,()"\\*]/g, " ").trim()}%`;

async function Accounts({ q, only }: { q: string; only: boolean }) {
  let query = supabaseAdmin.from("users").select("id, email, display_name, city, is_admin, is_banned, created_at").is("deleted_at", null).order("created_at", { ascending: false }).limit(LIMIT);
  if (q) query = query.or(`email.ilike.${pattern(q)},display_name.ilike.${pattern(q)}`);
  if (only) query = query.eq("is_banned", true);
  const { data } = await query;
  return (
    <>
      <Search tab="comptes" q={q} vue={only ? "bloques" : ""} label="Nom ou e-mail" toggle={{ on: only, key: "bloques", label: "Voir les comptes bloqués" }} />
      {!data?.length ? <p className="text-ink-soft">Aucun compte.</p> : (
        <ul className="space-y-3">
          {data.map((u) => (
            <li key={u.id} className="rounded-2xl bg-white p-4">
              <p className="font-semibold">{u.display_name || "Sans nom"}{u.is_admin ? " (administrateur)" : ""}{u.is_banned && <span className="ml-2 rounded-full bg-signal px-2 py-0.5 text-xs">Bloqué</span>}</p>
              <p className="break-all text-sm text-ink-soft">{u.email}{u.city ? `, ${u.city}` : ""}, inscrit {timeAgo(u.created_at)}</p>
              {!u.is_admin && (
                <details className="mt-2">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline">{u.is_banned ? "Réactiver ce compte" : "Bloquer ce compte"}</summary>
                  <AdminAction endpoint="/api/admin/moderation" options={[u.is_banned
                    ? { label: "Réactiver", body: { op: "unban", id: u.id }, tone: "primary" }
                    : { label: "Bloquer", body: { op: "ban", id: u.id }, tone: "danger" }]} />
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {data?.length === LIMIT && <p className="mt-3 text-sm text-ink-soft">Les {LIMIT} plus récents sont affichés. Utilise la recherche pour les autres.</p>}
    </>
  );
}

async function Listings({ q, removed }: { q: string; removed: boolean }) {
  let query = supabaseAdmin.from("listings").select("id, title, price, city, status, created_at, seller:users!listings_seller_id_fkey(display_name, email, is_banned)").in("status", removed ? ["removed"] : ["active", "reserved"]).order("created_at", { ascending: false }).limit(LIMIT);
  if (q) query = query.or(`title.ilike.${pattern(q)},city.ilike.${pattern(q)}`);
  const { data } = await query;
  return (
    <>
      <Search tab="annonces" q={q} vue={removed ? "retirees" : ""} label="Titre ou ville" toggle={{ on: removed, key: "retirees", label: "Voir les annonces retirées" }} />
      {!data?.length ? <p className="text-ink-soft">Aucune annonce.</p> : (
        <ul className="space-y-3">
          {data.map((l) => {
            const seller = l.seller as unknown as { display_name: string | null; email: string; is_banned: boolean } | null;
            return (
              <li key={l.id} className="rounded-2xl bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words font-semibold">{l.title}, {euros(Number(l.price))}</p>
                  {!removed && <Link href={`/marketplace/${l.id}`} className="shrink-0 text-sm underline">Voir</Link>}
                </div>
                <p className="break-all text-sm text-ink-soft">{seller?.display_name || seller?.email || "Vendeur inconnu"}{l.city ? `, ${l.city}` : ""}, {timeAgo(l.created_at)}{l.status === "reserved" ? ", réservée" : ""}</p>
                {l.status === "reserved" ? <p className="mt-2 text-sm">Une commande est en cours : elle se traite dans « Commandes ».</p> : removed && seller?.is_banned ? <p className="mt-2 text-sm">Réactive d&apos;abord le compte du vendeur.</p> : (
                  <details className="mt-2">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline">{removed ? "Remettre en ligne" : "Retirer cette annonce"}</summary>
                    <AdminAction endpoint="/api/admin/moderation" options={[removed
                      ? { label: "Remettre en ligne", body: { op: "restore", id: l.id }, tone: "primary" }
                      : { label: "Retirer", body: { op: "remove", id: l.id }, tone: "danger" }]} />
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {data?.length === LIMIT && <p className="mt-3 text-sm text-ink-soft">Les {LIMIT} plus récentes sont affichées. Utilise la recherche pour les autres.</p>}
    </>
  );
}

async function Orders() {
  const year = new Date().getFullYear();
  const [{ data: rows }, { data: sales }, { count: held }, { count: waiting }, { count: refunds }, { data: labels }] = await Promise.all([
    supabaseAdmin.from("transactions").select("id, title, amount, shipping, platform_fee, delivery, tracking, buyer:users!transactions_buyer_id_fkey(id, display_name), seller:users!transactions_seller_id_fkey(id, display_name), disputes(reason, details, created_at)").eq("status", "disputed").order("held_at"),
    supabaseAdmin.rpc("sales_year", { p_year: year }),
    supabaseAdmin.from("transactions").select("id", { count: "exact", head: true }).eq("status", "held"),
    supabaseAdmin.from("transactions").select("id", { count: "exact", head: true }).eq("status", "released").is("stripe_transfer_id", null),
    supabaseAdmin.from("transactions").select("id", { count: "exact", head: true }).eq("status", "refunded").is("stripe_refund_id", null).not("stripe_payment_intent_id", "is", null),
    supabaseAdmin.from("transactions").select("label_cost, status, shipped_at").eq("is_test", false).not("label_id", "is", null).gte("label_at", `${year}-01-01`).limit(10000),
  ]);
  // Un remboursement avant le dépôt annule le bordereau chez Boxtal.
  const sent = (labels ?? []).filter((l) => l.status !== "refunded" || l.shipped_at);
  const boxtal = sent.reduce((n, l) => n + Number(l.label_cost), 0);
  const fees = ((sales ?? []) as { fees: number }[]).reduce((n, s) => n + Number(s.fees), 0);
  type Person = { id: string; display_name: string | null } | null;
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3">
        {[[`Commissions ${year}, avant frais Stripe`, euros(Math.round(fees * 100) / 100)], ["Commandes en cours", held ?? 0], ["Versements en attente", waiting ?? 0], ["Remboursements à relancer", refunds ?? 0], [`Bordereaux FIGO ${year}`, sent.length], ["Coût Boxtal FIGO, hors taxes", euros(Math.round(boxtal * 100) / 100)]].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-4"><dt className="text-sm text-ink-soft">{k}</dt><dd className="font-display mt-1 text-2xl font-extrabold">{v}</dd></div>
        ))}
      </dl>
      <a href={`/api/admin/dac7?annee=${year}`} download className="btn btn-line w-full">Télécharger le récapitulatif fiscal {year}</a>
      <h2 className="font-display text-xl font-bold">Problèmes à trancher</h2>
      {!rows?.length ? <p className="text-ink-soft">Aucun problème en attente.</p> : (
        <ul className="space-y-4">
          {rows.map((o) => {
            const d = [o.disputes].flat()[0] as { details: string | null; created_at: string } | undefined;
            const buyer = o.buyer as unknown as Person, seller = o.seller as unknown as Person;
            return (
              <li key={o.id} className="rounded-2xl bg-white p-4">
                <p className="font-semibold">{o.title}, {euros(Number(o.amount) + Number(o.shipping))}</p>
                <p className="text-sm text-ink-soft">Acheteur : {buyer?.display_name ?? "?"}. Vendeur : {seller?.display_name ?? "?"}.{o.tracking ? ` Suivi : ${o.tracking}.` : ""}</p>
                {d && <p className="mt-2 whitespace-pre-line break-words text-sm">{d.details} <span className="text-ink-soft">({timeAgo(d.created_at)})</span></p>}
                <AdminAction endpoint={`/api/admin/litiges/${o.id}`} options={[
                  { label: "Rembourser l'acheteur", body: { action: "refund" }, tone: "primary" },
                  { label: "Payer le vendeur", body: { action: "release" } },
                ]} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

async function Reports() {
  const { data } = await supabaseAdmin.from("reports").select("*").eq("status", "open").order("created_at");
  if (!data?.length) return <p className="text-ink-soft">Aucun signalement en attente.</p>;

  // Regroupe par contenu signalé
  const groups = new Map<string, typeof data>();
  for (const r of data) {
    const k = `${r.target_type}:${r.target_id}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const href = (t: string, id: string) =>
    t === "listing" ? `/marketplace/${id}` : t === "gig" ? `/gigs/${id}` : t === "user" ? `/messages/${id}` : null;
  const label: Record<string, string> = { listing: "Annonce", gig: "Demande", user: "Profil", message: "Message" };

  return (
    <ul className="space-y-4">
      {[...groups.values()].map((rs) => {
        const first = rs[0];
        const link = href(first.target_type, first.target_id);
        return (
          <li key={first.id} className="rounded-2xl bg-white p-4">
            <div className="flex justify-between">
              <p className="font-semibold">{label[first.target_type]} signalé{rs.length > 1 ? ` ${rs.length} fois` : ""}</p>
              {link && <Link href={link} className="text-sm underline">Voir</Link>}
            </div>
            <ul className="mt-2 space-y-1 text-sm">
              {rs.map((r) => (
                <li key={r.id}>
                  <b>{REPORT_REASONS.find((x) => x.key === r.reason)?.label}</b>
                  {r.details ? ` : ${r.details}` : ""} <span className="text-ink-soft">({timeAgo(r.created_at)})</span>
                </li>
              ))}
            </ul>
            <AdminAction
              endpoint={`/api/admin/reports/${first.id}`}
              options={[
                { label: "Classer sans suite", body: { action: "dismiss" } },
                { label: "Retirer le contenu", body: { action: "remove" }, tone: "primary" },
                { label: "Bannir l'auteur", body: { action: "ban" }, tone: "danger" },
              ]}
            />
          </li>
        );
      })}
    </ul>
  );
}

async function Venues() {
  const [{ data: apps }, { data: venues }, { data: deals }] = await Promise.all([
    supabaseAdmin.from("venue_applications").select("*").eq("status", "pending").order("created_at"),
    supabaseAdmin.from("venues").select("*").order("name"),
    supabaseAdmin.from("venue_deals").select("*"),
  ]);

  return (
    <div className="space-y-8">
      <section>
        <h2 className="font-display text-xl font-bold">Candidatures</h2>
        <p className="text-sm text-ink-soft">
          Formulaire public : <Link href="/partenaires" className="underline">/partenaires</Link>. Valide après un appel et un accord écrit.
        </p>
        {!apps?.length ? <p className="mt-2 text-ink-soft">Aucune candidature.</p> : (
          <ul className="mt-3 space-y-3">
            {apps.map((a) => (
              <li key={a.id} className="rounded-2xl bg-white p-4 text-sm">
                <p className="text-base font-semibold">{a.venue_name} <span className="font-normal text-ink-soft">({a.venue_type}, {a.city})</span></p>
                <p>{a.address}</p>
                <p>{a.contact_name}, {a.email}{a.phone ? `, ${a.phone}` : ""}{a.siret ? `, SIRET ${a.siret}` : ""}</p>
                <p className="mt-2 rounded-xl bg-paper p-2"><b>Offre :</b> {a.offer}</p>
                <AdminAction endpoint="/api/admin/venues" options={[
                  { label: "Valider", body: { op: "approve", applicationId: a.id }, tone: "primary", needsNote: false },
                  { label: "Refuser", body: { op: "reject", applicationId: a.id }, needsNote: false },
                ]} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Partenaires</h2>
        {!venues?.length ? <p className="mt-2 text-ink-soft">Aucun partenaire pour l&apos;instant.</p> : (
          <ul className="mt-3 space-y-3">
            {venues.map((v) => (
              <li key={v.id} className={`rounded-2xl bg-white p-4 text-sm ${v.is_active ? "" : "opacity-60"}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-base font-semibold">{v.name} <span className="font-normal text-ink-soft">({v.city})</span></p>
                  <AdminAction endpoint="/api/admin/venues" options={[
                    { label: v.is_active ? "Désactiver" : "Réactiver", body: { op: "toggle", venueId: v.id, active: !v.is_active }, needsNote: false },
                  ]} />
                </div>
                <ul className="mt-1 space-y-1">
                  {(deals ?? []).filter((d) => d.venue_id === v.id).map((d) => (
                    <li key={d.id} className="flex items-center justify-between rounded-xl bg-paper px-3 py-1.5">
                      <span>{d.label}{d.valid_on ? `, ${d.valid_on}` : ""}</span>
                      <AdminAction endpoint="/api/admin/venues" options={[{ label: "×", body: { op: "delete_deal", dealId: d.id }, needsNote: false }]} />
                    </li>
                  ))}
                </ul>
                <DealForm venueId={v.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
