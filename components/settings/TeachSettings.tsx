"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { euros } from "@/lib/format";
import { TEACH_PRICE } from "@/lib/teach/commun";
import { Row, Section, linkBtn } from "./Section";

type View = { active: boolean; late: boolean; test: boolean; ending: boolean; end: string | null };

/** Abonnement du membre : état, résiliation, reprise. */
export function TeachSubscription({ sub }: { sub: View | null }) {
  const router = useRouter(), toast = useToast();
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false);
  async function change(cancel: boolean) {
    setBusy(true);
    const { error } = await call("/api/teach/abonnement", "PATCH", { cancel });
    setBusy(false); setAsking(false);
    toast(error ?? (cancel ? "Abonnement résilié. Tu ne seras plus prélevé." : "Ton abonnement continue."));
    router.refresh();
  }
  const end = sub?.end ?? "la fin du mois";
  const text = !sub ? `${euros(TEACH_PRICE)} par mois, sans engagement` : sub.test ? `Essai gratuit jusqu'au ${end}` : sub.ending ? `Résilié. Tu gardes l'accès jusqu'au ${end}`
    : sub.late ? "Dernier paiement refusé. Stripe va réessayer." : `${euros(TEACH_PRICE)} par mois, prochain paiement le ${end}`;
  return (
    <Section title="Teach">
      <Row label="Abonnement" sub={text}
        action={!sub ? <Link href="/teach" className={linkBtn}>Découvrir</Link> : sub.test ? undefined : sub.ending ? <button disabled={busy} onClick={() => change(false)} className={linkBtn}>Reprendre</button> : !asking && <button onClick={() => setAsking(true)} className={`${linkBtn} text-signal`}>Résilier</button>}>
        {asking && (
          <div><p className="text-sm text-ink-soft">Tu gardes Teach jusqu&apos;au {end}, puis plus rien n&apos;est prélevé. Tes rapports restent lisibles.</p>
            <div className="mt-2 flex flex-wrap items-center gap-4"><button disabled={busy} onClick={() => change(true)} className="btn bg-signal">{busy ? "Un instant…" : "Résilier l'abonnement"}</button><button onClick={() => setAsking(false)} className={linkBtn}>Garder Teach</button></div></div>
        )}
      </Row>
    </Section>
  );
}

/** Administrateur : qui corrige les copies, et avec quel compte. */
export function TeachEngine({ engine, tokensReady, claude, waiting }: { engine: "claude" | "tokens"; tokensReady: boolean; claude: { hasKey: boolean; seen: string | null }; waiting: number }) {
  const router = useRouter(), toast = useToast();
  const [busy, setBusy] = useState(false), [url, setUrl] = useState<string | null>(null), [asking, setAsking] = useState(false);
  async function choose(e: "claude" | "tokens") {
    if (e === engine) return;
    setBusy(true);
    const { error } = await call("/api/teach/reglages", "POST", { engine: e });
    setBusy(false);
    toast(error ?? (e === "tokens" ? "FIGO corrige maintenant avec ses jetons." : "Les copies attendent maintenant ta conversation Claude."));
    router.refresh();
  }
  async function connect() {
    setBusy(true);
    const { data, error } = await call<{ url: string }>("/api/teach/reglages", "POST", { newKey: true });
    setBusy(false); setAsking(false);
    if (error || !data) return toast(error ?? "Création impossible.");
    setUrl(data.url); router.refresh();
  }
  const side = (e: "claude" | "tokens", label: string) => (
    <button type="button" role="radio" aria-checked={engine === e} disabled={busy} onClick={() => choose(e)} className={`min-h-12 rounded-full px-3 font-semibold ${engine === e ? "bg-sticker" : "text-ink-soft"}`}>{label}</button>
  );
  return (
    <Section title="Correction des copies Teach">
      <Row label="Qui corrige ?" sub="Toi seul vois ce réglage. Il vaut pour tous les abonnés.">
        <div role="radiogroup" aria-label="Correcteur" className="grid grid-cols-2 gap-1 rounded-full bg-paper p-1">{side("claude", "Conversation Claude")}{side("tokens", "Jetons FIGO")}</div>
        <p className="mt-3 text-sm text-ink-soft">{engine === "tokens" ? "Chaque copie est corrigée toute seule en quelques minutes, au prix d'environ 0,60 $ au plus sur ton compte Anthropic." : "Rien n'est dépensé en jetons. Les copies attendent que tu demandes à Claude de les corriger."}</p>
        {!tokensReady && <p className="mt-2 text-sm text-ink-soft">Pour utiliser les jetons, ajoute la clé <b className="text-ink">ANTHROPIC_API_KEY</b> dans FAUCONDEV, FIGO, Variables.</p>}
      </Row>
      <Row label="Copies en attente" sub={waiting ? `${waiting} à corriger` : "Aucune"} />
      <Row label="Connexion à Claude" sub={!claude.hasKey ? "Pas encore connectée" : claude.seen ? `Dernier passage : ${claude.seen}` : "Adresse créée, Claude n'est pas encore passé"}
        action={!asking && <button disabled={busy} onClick={() => (claude.hasKey ? setAsking(true) : connect())} className={linkBtn}>{claude.hasKey ? "Changer l'adresse" : "Créer l'adresse"}</button>}>
        {asking && <div><p className="text-sm text-ink-soft">L&apos;ancienne adresse cessera de marcher.</p><div className="mt-2 flex flex-wrap items-center gap-4"><button disabled={busy} onClick={connect} className="btn btn-main">Créer une nouvelle adresse</button><button onClick={() => setAsking(false)} className={linkBtn}>Annuler</button></div></div>}
        {url && (
          <div className="space-y-3 rounded-2xl bg-paper p-4 text-sm">
            <p>Dans Claude, ouvre Paramètres, Connecteurs, puis ajoute un connecteur personnalisé avec cette adresse. Elle contient une clé secrète et ne s&apos;affiche qu&apos;une fois.</p>
            <input readOnly value={url} aria-label="Adresse du connecteur" onFocus={(e) => e.target.select()} className="field" />
            <button type="button" onClick={() => navigator.clipboard.writeText(url).then(() => toast("Adresse copiée."), () => toast("Copie impossible : sélectionne l'adresse."))} className="btn btn-main">Copier l&apos;adresse</button>
            <p>Dis ensuite à Claude : « Corrige les copies en attente sur FIGO Teach ».</p>
          </div>
        )}
      </Row>
    </Section>
  );
}
