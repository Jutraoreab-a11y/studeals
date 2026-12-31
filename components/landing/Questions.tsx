import { SHIP_DAYS } from "@/lib/pricing";

const QA = [
  ["Quand le vendeur est-il payé ?", "Quand tu confirmes que tout va bien. En main propre, tu confirmes sur place. Si tu ne réponds pas et ne signales rien, la commande se termine toute seule après un délai écrit dans les conditions."],
  ["Et si l'objet n'arrive pas ou n'est pas le bon ?", `Tu signales le problème dans ta commande et l'argent reste bloqué le temps de l'examen. Si le vendeur n'a rien envoyé ni remis sous ${SHIP_DAYS} jours, tu es remboursé en totalité.`],
  ["Est-ce que publier est payant ?", "Non, publier est gratuit. FIGO prend des frais seulement quand l'objet est vendu, à l'acheteur et au vendeur. Ils sont détaillés dans les conditions, et l'acheteur voit le total avant de payer."],
  ["Main propre ou colis ?", "Le vendeur propose, tu choisis. Pour un petit colis jusqu'à 1 kg, tu paies l'envoi en point relais et le vendeur imprime un bordereau déjà payé."],
  ["Comment marche l'abonnement aux corrections ?", "Tu ajoutes ton sujet et son corrigé, puis ta copie. Tu reçois une note estimée et quoi travailler. L'abonnement est mensuel : tu résilies quand tu veux et tu gardes l'accès jusqu'à la fin du mois payé."],
  ["Qui peut s'inscrire ?", "Toute personne de 18 ans ou plus, à titre personnel. Les comptes professionnels sont refusés."],
] as const;

const LD = JSON.stringify({
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: QA.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
}).replace(/</g, "\\u003c");

export function Questions() {
  return (
    <section id="questions" aria-labelledby="questions-titre" className="mx-auto grid max-w-6xl scroll-mt-6 gap-8 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-[1fr_1.6fr]">
      <h2 id="questions-titre" className="font-display text-balance text-3xl font-extrabold leading-tight md:text-5xl">Avant de te lancer</h2>
      <div className="divide-y divide-line border-y border-line">
        {QA.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex min-h-14 list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {q}<span aria-hidden className="text-2xl leading-none text-sticker group-open:rotate-45">+</span>
            </summary>
            <p className="max-w-[65ch] pb-5 leading-relaxed text-ink-soft">{a}</p>
          </details>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: LD }} />
    </section>
  );
}
