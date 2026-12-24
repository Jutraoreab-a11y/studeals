"use client";
import { loadStripe } from "@stripe/stripe-js/pure";
import { useEffect, useRef, useState } from "react";
import { STRIPE_PUBLIC_KEY } from "@/lib/stripe-public";

let ready: ReturnType<typeof loadStripe> | null = null;

/** Formulaire de carte de Stripe affiché dans FIGO : l'acheteur ne change jamais de site. */
export function CheckoutForm({ secret, orderId, onClose }: { secret: string; orderId: string; onClose: () => void }) {
  const card = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "open" | "done" | "error">("loading");

  useEffect(() => {
    let live = true;
    let form: { destroy: () => void } | null = null;
    card.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    card.current?.focus({ preventScroll: true });
    (async () => {
      const stripe = await (ready ??= loadStripe(STRIPE_PUBLIC_KEY, { locale: "fr" }));
      if (!stripe || !live) return;
      const page = await stripe.createEmbeddedCheckoutPage({
        fetchClientSecret: async () => secret,
        onComplete: () => { if (live) setState("done"); window.location.assign(`/commandes/${orderId}`); },
      });
      if (!live || !box.current) return page.destroy();
      form = page;
      page.mount(box.current);
      setState("open");
    })().catch(() => { ready = null; if (live) setState("error"); });
    return () => { live = false; form?.destroy(); };
  }, [secret, orderId]);

  return (
    <section ref={card} tabIndex={-1} aria-label="Paiement" className="scroll-mt-24 overflow-hidden rounded-3xl bg-white outline-none">
      <div className="flex items-center justify-between gap-4 p-4">
        <h2 className="font-display text-2xl font-bold">Paiement</h2>
        {state !== "done" && <button type="button" onClick={onClose} className="btn btn-line">Retour</button>}
      </div>
      <p role="status" className="px-4 text-ink-soft empty:hidden">
        {state === "loading" ? "Ouverture du paiement…" : state === "done" ? "Paiement reçu, on prépare ta commande…" : ""}
      </p>
      {state === "error" && <p role="alert" className="px-4 pb-4">Le paiement ne s&apos;affiche pas. Tu n&apos;as pas été débité. Vérifie ta connexion ou ton bloqueur de publicité, puis réessaie.</p>}
      <div ref={box} className="min-h-4 pb-2" />
    </section>
  );
}
