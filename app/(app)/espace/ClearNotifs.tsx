"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { createClient } from "@/lib/supabase/client";

export function ClearNotifs({ userId }: { userId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button disabled={busy} className="py-2 text-sm underline disabled:opacity-50" onClick={async () => {
      setBusy(true);
      const { error } = await createClient().from("notifications").delete().eq("user_id", userId);
      setBusy(false);
      if (error) return toast("Impossible d'effacer pour le moment.");
      router.refresh();
    }}>Tout effacer</button>
  );
}
