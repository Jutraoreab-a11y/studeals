"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { createClient } from "@/lib/supabase/client";

export function CheckinButton({ venueId, userId, today, going }: { venueId: string; userId: string; today: string; going: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [on, setOn] = useState(going);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const before = on;
    setOn(!before); // réponse immédiate, corrigée si l'enregistrement échoue
    setBusy(true);
    const t = createClient().from("nightlife_checkins");
    const { error } = before
      ? await t.delete().eq("venue_id", venueId).eq("user_id", userId).eq("date", today)
      : await t.insert({ venue_id: venueId, user_id: userId, date: today });
    setBusy(false);
    if (error) { setOn(before); return toast("Impossible pour le moment. Réessaie."); }
    router.refresh();
  }
  return <button onClick={toggle} disabled={busy} aria-pressed={on} className={`btn w-full ${on ? "btn-main" : "btn-line"}`}>{on ? "J'y vais, c'est noté" : "J'y vais ce soir"}</button>;
}
