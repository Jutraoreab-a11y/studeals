import { TeachTabs } from "@/components/teach/TeachTabs";
import { requireProfile } from "@/lib/supabase/server";
import { teachAccess } from "@/lib/teach/serveur";

export default async function TeachLayout({ children }: { children: React.ReactNode }) {
  const { on } = await teachAccess(await requireProfile());
  return (
    <div>
      {on && <TeachTabs />}
      {children}
    </div>
  );
}
