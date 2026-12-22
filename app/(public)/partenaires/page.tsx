import { PartnerForm } from "./PartnerForm";

export const metadata = { title: "Devenir bar partenaire | FIGO" };

export default function PartnersPage() {
  return (
    <div className="pt-6">
      <h1 className="font-display text-4xl font-extrabold leading-none">Remplis ton bar les soirs creux.</h1>
      <p className="mt-3 text-lg text-ink-soft">
        Sur FIGO, les étudiants regardent où sortir ce soir dans leur ville. Tu proposes une réduction, ils la voient.
      </p>

      <dl className="mt-8 space-y-5">
        <div>
          <dt className="font-semibold">Gratuit pour toi</dt>
          <dd className="text-ink-soft">Aucun abonnement, aucune commission. Ta seule contrepartie : une offre pour les membres.</dd>
        </div>
        <div>
          <dt className="font-semibold">Tu sais combien vont venir</dt>
          <dd className="text-ink-soft">Les étudiants annoncent « J&apos;y vais ce soir ».</dd>
        </div>
        <div>
          <dt className="font-semibold">Tu gardes la main</dt>
          <dd className="text-ink-soft">Tu changes ton offre quand tu veux, tu arrêtes quand tu veux, sans préavis.</dd>
        </div>
      </dl>

      <section className="mt-10 rounded-3xl bg-white p-5">
        <h2 className="font-display text-2xl font-bold">Candidater</h2>
        <p className="mt-1 text-sm text-ink-soft">On te recontacte pour valider ensemble l&apos;offre.</p>
        <PartnerForm />
      </section>
    </div>
  );
}
