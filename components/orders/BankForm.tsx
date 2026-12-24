"use client";
import { loadConnectAndInitialize } from "@stripe/connect-js/pure";
import { useEffect, useRef, useState } from "react";
import { call } from "@/lib/auth-client";
import { STRIPE_PUBLIC_KEY } from "@/lib/stripe-public";

const LOOK = {
  overlays: "dialog" as const,
  variables: {
    fontFamily: "system-ui, sans-serif", borderRadius: "14px",
    colorPrimary: "#ffe14d", colorBackground: "#1a1c38", colorText: "#f3f3ff", colorSecondaryText: "#a8abd4", colorBorder: "#4a4e80", colorDanger: "#ff7d9d",
    buttonPrimaryColorBackground: "#ffe14d", buttonPrimaryColorBorder: "#ffe14d", buttonPrimaryColorText: "#14152b",
    buttonSecondaryColorBackground: "#30335c", buttonSecondaryColorBorder: "#30335c", buttonSecondaryColorText: "#f3f3ff",
    actionPrimaryColorText: "#ffe14d", actionSecondaryColorText: "#f3f3ff", formBackgroundColor: "#0e0f22", formHighlightColorBorder: "#ffe14d", formAccentColor: "#ffe14d",
    offsetBackgroundColor: "#14152b",
  },
};

/** Identité et IBAN du vendeur : formulaire de Stripe affiché dans FIGO, qui ne voit rien de ce qui est saisi. */
export function BankForm({ manage, onDone }: { manage: boolean; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  const [state, setState] = useState<"loading" | "open" | "error">("loading");
  const [problem, setProblem] = useState("");
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    let live = true;
    const host = box.current!;
    const fail = (text?: string) => { if (live) { setProblem(text ?? ""); setState("error"); } };
    try {
      const connect = loadConnectAndInitialize({
        publishableKey: STRIPE_PUBLIC_KEY, locale: "fr-FR", appearance: LOOK,
        fetchClientSecret: async () => {
          const { data, error } = await call<{ secret?: string; url?: string }>("/api/paiements/compte", "POST");
          if (error || !data) { fail(error); throw new Error(error ?? "indisponible"); }
          if (!data.secret) { window.location.assign(data.url!); throw new Error("page de Stripe"); }
          return data.secret;
        },
      });
      const shown = () => { if (live) setState((s) => (s === "error" ? s : "open")); };
      if (manage) {
        const el = connect.create("account-management");
        el.setOnLoaderStart(shown);
        el.setOnLoadError(() => fail());
        host.append(el);
      } else {
        const el = connect.create("account-onboarding");
        el.setOnLoaderStart(shown);
        el.setOnLoadError(() => fail());
        el.setOnExit(() => done.current());
        host.append(el);
      }
    } catch { fail(); }
    return () => { live = false; host.replaceChildren(); };
  }, [manage]);

  return (
    <div>
      <p role="status" className="text-ink-soft empty:hidden">{state === "loading" ? "Ouverture du formulaire sécurisé…" : ""}</p>
      {state === "error" && <p role="alert">{problem || "Le formulaire ne s'affiche pas. Vérifie ta connexion ou ton bloqueur de publicité, puis réessaie."}</p>}
      <div ref={box} />
    </div>
  );
}
