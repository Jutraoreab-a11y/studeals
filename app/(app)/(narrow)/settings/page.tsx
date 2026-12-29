import { DataSettings, LogoutButton } from "@/components/settings/DataSettings";
import { ProfileSettings } from "@/components/settings/ProfileSettings";
import { SecuritySettings } from "@/components/settings/SecuritySettings";
import { displayName } from "@/lib/profile";
import { requireProfile } from "@/lib/supabase/server";
import { TeachEngine, TeachSubscription } from "@/components/settings/TeachSettings";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { claudeState, engine, subActive, subscription, tokensReady } from "@/lib/teach/serveur";

export const metadata = { title: "Paramètres | FIGO" };

export default async function SettingsPage() {
  const me = await requireProfile();
  const sub = await subscription(me.id);
  const shown = sub && (subActive(sub) || sub.status === "past_due") ? {
    active: subActive(sub), late: sub.status === "past_due", test: sub.is_test, ending: sub.cancel_at_period_end,
    end: sub.current_period_end && new Date(sub.current_period_end).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" }),
  } : null;
  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">Paramètres</h1>
      <ProfileSettings name={displayName(me)} avatarUrl={me.avatar_url} city={me.city ?? ""} />
      <SecuritySettings email={me.email} passwordSetAt={me.password_set_at} />
      <TeachSubscription sub={shown} />
      {me.is_admin && <Engine />}
      <DataSettings />
      <LogoutButton />
    </div>
  );
}

/** Réglage du correcteur de Teach, chargé pour l'administrateur seulement. */
async function Engine() {
  const [current, claude, { count }] = await Promise.all([
    engine(), claudeState(), supabaseAdmin.from("teach_attempts").select("id", { count: "exact", head: true }).in("status", ["queued", "running"]),
  ]);
  const seen = claude.seen && new Date(claude.seen).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long", timeStyle: "short" });
  return <TeachEngine engine={current} tokensReady={tokensReady()} claude={{ hasKey: claude.hasKey, seen }} waiting={count ?? 0} />;
}
