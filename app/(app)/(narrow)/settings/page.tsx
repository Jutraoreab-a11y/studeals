import { DataSettings, LogoutButton } from "@/components/settings/DataSettings";
import { ProfileSettings } from "@/components/settings/ProfileSettings";
import { SecuritySettings } from "@/components/settings/SecuritySettings";
import { displayName } from "@/lib/profile";
import { requireProfile } from "@/lib/supabase/server";

export const metadata = { title: "Paramètres | FIGO" };

export default async function SettingsPage() {
  const me = await requireProfile();
  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">Paramètres</h1>
      <ProfileSettings name={displayName(me)} avatarUrl={me.avatar_url} city={me.city ?? ""} />
      <SecuritySettings email={me.email} passwordSetAt={me.password_set_at} />
      <DataSettings />
      <LogoutButton />
    </div>
  );
}
