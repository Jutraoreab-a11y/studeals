/** Quatre problèmes de l'étudiant et la réponse de FIGO à chacun, juste après le haut de page. */
const CARDS = [
  { title: "Ce que tu veux", problem: "T'équiper ou vider ta chambre sans y laisser ton budget du mois.", answer: "Des annonces d'étudiants, triées par ville et par catégorie." },
  { title: "Tes chances, seul", problem: "Sur les grandes plateformes, ton annonce se noie au milieu des professionnels.", answer: "Ici, les comptes professionnels sont refusés." },
  { title: "Le délai", problem: "Des jours à chercher et des messages sans réponse, alors que la rentrée approche.", answer: "Tu crées une alerte. Tu es prévenu quand l'objet arrive dans ta ville." },
  { title: "Les sacrifices", problem: "Payer d'avance un inconnu, ou acheter neuf et trop cher.", answer: "Ton argent reste bloqué tant que la commande n'est pas terminée." },
];

export default function Promesse() {
  return (
    <section aria-labelledby="promesse" className="bg-night">
      <div className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24">
        <h2 id="promesse" className="font-display max-w-[20ch] text-balance text-3xl font-extrabold leading-tight md:text-5xl">Ce que ça te coûte de chercher seul</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((c) => (
            <li key={c.title} className="flex flex-col rounded-3xl bg-white p-6">
              <h3 className="font-display text-xl font-extrabold">{c.title}</h3>
              <p className="mt-3 text-ink-soft">{c.problem}</p>
              <p className="mt-auto pt-6 font-semibold"><span className="block text-sm text-sticker">Avec FIGO</span>{c.answer}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
