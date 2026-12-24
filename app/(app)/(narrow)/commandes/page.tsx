import Link from "next/link";
import { BankCard } from "@/components/orders/BankCard";
import { TaxForm } from "@/components/orders/TaxForm";
import { euros } from "@/lib/format";
import { stateLabel } from "@/lib/order-text";
import { refreshSeller } from "@/lib/orders";
import { totals } from "@/lib/pricing";
import { canPay } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient, requireProfile } from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const metadata = { title: "Achats et ventes | FIGO" };
const COLS = "id, type, reference_id, buyer_id, seller_id, amount, platform_fee, seller_fee, seller_total, parcel_g, relay, delivered_at, shipping, delivery, title, status, is_test, ship_address, tracking, created_at, held_at, shipped_at, released_at, closed_at, close_reason";

export default async function OrdersPage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const open = canPay(me);
  let bank = { ready: me.payouts_enabled, started: !!me.stripe_account_id };
  if (open && me.stripe_account_id && !me.payouts_enabled) bank = await refreshSeller(me.id, me.stripe_account_id).catch(() => bank);

  const [{ data: bought }, { data: sold }, { data: waiting }, { data: year }, { data: tax }] = await Promise.all([
    supabase.from("transactions").select(COLS).eq("buyer_id", me.id).not("status", "in", "(pending,failed)").order("created_at", { ascending: false }).limit(100),
    supabase.from("transactions").select(COLS).eq("seller_id", me.id).not("held_at", "is", null).order("created_at", { ascending: false }).limit(100),
    supabaseAdmin.from("transactions").select("seller_total").eq("seller_id", me.id).eq("status", "released").is("stripe_transfer_id", null),
    supabaseAdmin.rpc("sales_year", { p_year: new Date().getFullYear(), p_seller: me.id }),
    supabaseAdmin.from("seller_tax_info").select("user_id").eq("user_id", me.id).maybeSingle(),
  ]);
  const due = (waiting ?? []).reduce((n, t) => n + Number(t.seller_total), 0);
  const y = year?.[0];
  const near = !!y && (y.reportable || y.goods_count >= 20 || Number(y.goods_amount) >= 1500);

  const list = (rows: Order[], seller: boolean) => (
    <ul className="mt-4 divide-y divide-line rounded-3xl bg-white">
      {rows.map((o) => (
        <li key={o.id}>
          <Link href={`/commandes/${o.id}`} className="flex min-h-14 items-center justify-between gap-4 p-4">
            <span className="min-w-0"><b className="block truncate">{o.title}</b><span className="text-sm text-ink-soft">{o.is_test && "Essai, "}{stateLabel(o)}</span></span>
            <span className="font-display shrink-0 text-xl font-bold">{euros(o.is_test ? 0 : seller ? Number(o.seller_total) : totals(o.amount, o.shipping).total)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-12">
      <section>
        <h1 className="font-display text-4xl font-extrabold">Achats et ventes</h1>
        <h2 className="font-display mt-8 text-2xl font-bold">Mes ventes</h2>
        {sold?.length ? list(sold as Order[], true) : <p className="mt-2 text-ink-soft">Rien de vendu pour l&apos;instant. <Link href="/marketplace/new" className="underline">Publier une annonce</Link></p>}
      </section>
      <BankCard ready={bank.ready} started={bank.started} waiting={due} open={open} />
      <section>
        <h2 className="font-display text-2xl font-bold">Mes achats</h2>
        {bought?.length ? list(bought as Order[], false) : <p className="mt-2 text-ink-soft">Aucun achat pour l&apos;instant. <Link href="/marketplace" className="underline">Voir les annonces</Link></p>}
      </section>
      {(near || tax) && <TaxForm saved={!!tax} required={!!y?.reportable && !tax} />}
    </div>
  );
}
