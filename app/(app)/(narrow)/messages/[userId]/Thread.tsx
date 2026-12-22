"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toaster";
import { createClient } from "@/lib/supabase/client";

export type Message = { id: string; sender_id: string; body: string; created_at: string };

export function Thread({ me, other, initial, listingId, gigId, canWrite }: {
  me: string; other: string; initial: Message[]; listingId: string | null; gigId: string | null; canWrite: boolean;
}) {
  const [supabase] = useState(createClient);
  const router = useRouter();
  const toast = useToast();
  const [messages, setMessages] = useState(initial);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const last = useRef(initial.filter((m) => m.sender_id === other).at(-1)?.created_at ?? "1970-01-01");

  const add = useCallback((more: Message[]) => setMessages((prev) => {
    const known = new Set(prev.map((m) => m.id));
    const fresh = more.filter((m) => !known.has(m.id));
    return fresh.length ? [...prev, ...fresh] : prev;
  }), []);
  const markRead = useCallback(
    () => supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("recipient_id", me).eq("sender_id", other).is("read_at", null),
    [supabase, me, other],
  );

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages.length]);
  // À l'ouverture : tout marquer comme lu, puis actualiser la pastille de l'en-tête.
  useEffect(() => { markRead().then(() => router.refresh()); }, [markRead, router]);

  // Nouveaux messages : vérification toutes les 4 secondes, seulement quand la page est visible.
  useEffect(() => {
    let stop = false;
    const check = async () => {
      if (stop || document.hidden) return;
      const { data } = await supabase.from("messages").select("id, sender_id, body, created_at")
        .eq("recipient_id", me).eq("sender_id", other).gt("created_at", last.current).order("created_at").limit(50);
      if (stop || !data?.length) return;
      last.current = data.at(-1)!.created_at;
      add(data as Message[]);
      await markRead();
    };
    const t = setInterval(check, 4000);
    document.addEventListener("visibilitychange", check);
    return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [supabase, me, other, add, markRead]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    const { data, error } = await supabase.from("messages")
      .insert({ sender_id: me, recipient_id: other, body: text, listing_id: listingId, gig_id: gigId }).select("id, sender_id, body, created_at").single();
    setBusy(false);
    if (error || !data) return toast(error?.message.includes("Trop de messages") ? "Tu écris trop vite, attends une minute." : "Message non envoyé. Réessaie.");
    add([data as Message]);
    setBody("");
  }

  return (
    <>
      <ul aria-live="polite" className="mt-5 space-y-2.5 pb-24">
        {!messages.length && <li className="text-center text-ink-soft">Écris le premier message.</li>}
        {messages.map((m) => (
          <li key={m.id} className={`flex ${m.sender_id === me ? "justify-end" : ""}`}>
            <p className={`max-w-[82%] whitespace-pre-line break-words rounded-2xl px-4 py-2.5 ${m.sender_id === me ? "bg-sticker" : "bg-white"}`}>{m.body}</p>
          </li>
        ))}
      </ul>
      <div ref={end} />
      {canWrite ? (
        <form onSubmit={send} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-xl gap-2.5 px-4 py-3">
            <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder="Ton message" aria-label="Ton message" autoComplete="off" enterKeyHint="send" className="field" />
            <button disabled={busy || !body.trim()} className="btn btn-main shrink-0">{busy ? "Envoi…" : "Envoyer"}</button>
          </div>
        </form>
      ) : <p className="card text-center text-ink-soft">Tu ne peux plus écrire dans cette conversation.</p>}
    </>
  );
}
