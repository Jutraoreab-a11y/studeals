import { z } from "zod";
import { MAX_PRICE, MAX_SHIPPING, MIN_PRICE, parcelOf } from "@/lib/pricing";

/** Tout ce dont un étudiant peut avoir besoin. La personne peut aussi écrire sa propre catégorie. */
export const CATEGORIES = [
  "Livres et cours", "Fournitures et calculatrices", "Ordinateurs et tablettes", "Téléphones", "Image et son",
  "Jeux vidéo et consoles", "Gros électroménager", "Petit électroménager", "Cuisine et vaisselle", "Meubles",
  "Lit et literie", "Bureau et chaises", "Déco et luminaires", "Linge de maison", "Vêtements femme",
  "Vêtements homme", "Chaussures", "Sacs et bagages", "Montres et bijoux", "Beauté et bien-être", "Vélos",
  "Trottinettes", "Voitures et scooters", "Sport et fitness", "Instruments de musique", "Billets et sorties",
  "Jeux et loisirs", "Bricolage et outils", "Plantes et jardin", "Animaux et accessoires", "Colocation et logement",
  "Cours particuliers", "À donner", "Autre",
] as const;
export const ROOM_CATEGORY = "Colocation et logement";

export const DELIVERY = [
  { key: "hand", label: "En main propre", short: "Main propre" },
  { key: "post", label: "Par colis", short: "Colis" },
  { key: "both", label: "Les deux", short: "Main propre ou colis" },
] as const;
export const deliveryLabel = (k: string) => DELIVERY.find((d) => d.key === k)?.short ?? "Main propre";

export const MAX_PHOTOS = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
export const CityName = text(2, 80);
const photo = z.string().url().max(500).refine((u) => u.includes("/storage/v1/object/public/listings/"));

export const ListingBody = z.object({
  title: text(3, 80),
  description: z.string().trim().max(3000),
  price: z.number().min(0).max(100000),
  category: text(2, 40),
  city: CityName,
  delivery: z.enum(["hand", "post", "both"]),
  shipping_price: z.number().min(0).max(MAX_SHIPPING),
  parcel_g: z.union([z.literal(500), z.literal(1000)]).nullable().default(null),
  is_urgent: z.boolean(),
  images: z.array(photo).max(MAX_PHOTOS),
}).strict().refine((b) => b.category === ROOM_CATEGORY || b.price === 0 || (b.price >= MIN_PRICE && b.price <= MAX_PRICE));
export type ListingInput = z.infer<typeof ListingBody>;

/** Passe du formulaire aux colonnes de la base. */
export function toRow(b: ListingInput) {
  const { category, description, ...rest } = b;
  const post = b.delivery !== "hand" && b.price > 0 && category !== ROOM_CATEGORY;
  const parcel = post ? parcelOf(b.parcel_g) : null;
  return {
    ...rest,
    price: Math.round(b.price * 100) / 100,
    parcel_g: parcel?.g ?? null,
    shipping_price: parcel ? parcel.price : post ? Math.round(b.shipping_price * 100) / 100 : 0,
    description: description || null,
    subcategory: category,
    category: category === ROOM_CATEGORY ? "room_match" as const : "goods" as const,
  };
}

/** Même normalisation que la fonction SQL norm() : sans accents ni majuscules. */
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Motif sûr pour un filtre « contient » : les caractères spéciaux de la recherche sont retirés. */
export const likeText = (s: string) => norm(s).replace(/[%_\\,()*"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
/** Identifiant valable dans une adresse de page (évite une erreur de base sur un lien abîmé). */
export const isId = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
