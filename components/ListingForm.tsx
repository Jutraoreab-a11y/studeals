"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CityInput } from "@/components/CityInput";
import { useToast } from "@/components/Toaster";
import { call, sendPhoto } from "@/lib/auth-client";
import { CATEGORIES, DELIVERY, MAX_PHOTOS, ROOM_CATEGORY } from "@/lib/listings";
import { MAX_PRICE, MAX_SHIPPING, MIN_PRICE } from "@/lib/pricing";
import type { Listing } from "@/types/database";

const OWN = "__autre__";

export function ListingForm({ city: homeCity = "", listing }: { city?: string; listing?: Listing }) {
  const router = useRouter();
  const toast = useToast();
  const isListed = !listing || (CATEGORIES as readonly string[]).includes(listing.subcategory);
  const [images, setImages] = useState<string[]>(listing?.images ?? []);
  const [title, setTitle] = useState(listing?.title ?? "");
  const [choice, setChoice] = useState(listing ? (isListed ? listing.subcategory : OWN) : "");
  const [own, setOwn] = useState(isListed ? "" : listing!.subcategory);
  const [price, setPrice] = useState(listing ? String(Number(listing.price)).replace(".", ",") : "");
  const [city, setCity] = useState(listing?.city ?? homeCity);
  const [delivery, setDelivery] = useState<Listing["delivery"]>(listing?.delivery ?? "hand");
  const [shipping, setShipping] = useState(Number(listing?.shipping_price) ? String(Number(listing!.shipping_price)).replace(".", ",") : "");
  const [description, setDescription] = useState(listing?.description ?? "");
  const [urgent, setUrgent] = useState(listing?.is_urgent ?? false);
  const [sending, setSending] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const category = choice === OWN ? own.trim() : choice;
  const isRoom = category === ROOM_CATEGORY;
  const byPost = !isRoom && delivery !== "hand";

  async function addPhotos(files: File[]) {
    setError(null);
    const room = files.slice(0, MAX_PHOTOS - images.length);
    if (files.length > room.length) toast(`${MAX_PHOTOS} photos maximum.`);
    setSending(room.length);
    for (const f of room) {
      const { url, error } = await sendPhoto(f, "annonce");
      if (url) setImages((l) => [...l, url]);
      else setError(error!);
      setSending((n) => n - 1);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const amount = Number(price.replace(/\s/g, "").replace(",", "."));
    if (title.trim().length < 3) return setError("Donne un titre à ton annonce (3 caractères minimum).");
    if (category.length < 2) return setError("Choisis une catégorie, ou écris la tienne.");
    if (price.trim() === "" || !Number.isFinite(amount) || amount < 0 || amount > 100000) return setError("Indique un prix. Mets 0 si tu donnes.");
    if (!isRoom && amount > 0 && (amount < MIN_PRICE || amount > MAX_PRICE)) return setError(`Sur FIGO, le prix va de ${MIN_PRICE} à ${MAX_PRICE} €. Mets 0 si tu donnes.`);
    const port = byPost ? Number(shipping.replace(",", ".") || 0) : 0;
    if (!Number.isFinite(port) || port > MAX_SHIPPING) return setError(`Les frais d'envoi vont de 0 à ${MAX_SHIPPING} €.`);
    if (city.trim().length < 2) return setError("Indique la ville où se trouve l'annonce.");
    setBusy(true);
    setError(null);
    const { data, error } = await call(listing ? `/api/listings/${listing.id}` : "/api/listings", listing ? "PATCH" : "POST", {
      title: title.trim(), description: description.trim(), price: amount, category, city: city.trim(),
      delivery: isRoom ? "hand" : delivery, shipping_price: port, is_urgent: urgent, images,
    });
    if (error) { setBusy(false); return setError(error); }
    toast(listing ? "Annonce modifiée." : "Ton annonce est en ligne.");
    router.replace(`/marketplace/${data!.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
      <fieldset>
        <legend className="font-semibold">Photos <span className="font-normal text-ink-soft">(jusqu&apos;à {MAX_PHOTOS})</span></legend>
        <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((src, i) => (
            <div key={src} className="relative aspect-square overflow-hidden rounded-2xl bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => setImages(images.filter((x) => x !== src))} aria-label={`Retirer la photo ${i + 1}`}
                className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-full bg-paper text-xl">×</button>
            </div>
          ))}
          {Array.from({ length: sending }, (_, i) => <div key={i} className="skeleton aspect-square" />)}
          {images.length + sending < MAX_PHOTOS && (
            <label className="grid aspect-square cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line text-center text-sm font-semibold focus-within:border-sticker hover:border-ink-soft">
              Ajouter
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addPhotos([...(e.target.files ?? [])]); e.target.value = ""; }} />
            </label>
          )}
        </div>
      </fieldset>

      <label className="block font-semibold">Titre
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Micro-ondes en bon état" className="field mt-1.5" />
      </label>

      <div>
        <label className="block font-semibold">Catégorie
          <select value={choice} onChange={(e) => setChoice(e.target.value)} className="field mt-1.5">
            <option value="" disabled>Choisir dans la liste</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            <option value={OWN}>Écrire ma catégorie…</option>
          </select>
        </label>
        {choice === OWN && <input autoFocus value={own} onChange={(e) => setOwn(e.target.value)} maxLength={40} placeholder="Ta catégorie" aria-label="Ta catégorie" className="field mt-2.5" />}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block font-semibold">{isRoom ? "Loyer par mois (€)" : "Prix (€)"}
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ""))} maxLength={9} placeholder={isRoom ? "" : `${MIN_PRICE} minimum, 0 si tu donnes`} className="field mt-1.5" />
        </label>
        <div><p className="mb-1.5 font-semibold">Ville où se trouve l&apos;annonce</p>
          <CityInput value={city} onChange={setCity} label="Ville où se trouve l'annonce" placeholder="Tape les premières lettres" />
        </div>
      </div>

      {!isRoom && (
        <fieldset>
          <legend className="font-semibold">Remise de l&apos;objet</legend>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
            {DELIVERY.map((d) => (
              <label key={d.key} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 px-3 font-semibold focus-within:outline-3 focus-within:outline-sticker ${delivery === d.key ? "border-sticker bg-sticker" : "border-line bg-white"}`}>
                <input type="radio" name="delivery" checked={delivery === d.key} onChange={() => setDelivery(d.key)} className="sr-only" />{d.label}
              </label>
            ))}
          </div>
          {byPost && (
            <label className="mt-4 block font-semibold">Frais d&apos;envoi (€) <span className="font-normal text-ink-soft">(payés par l&apos;acheteur, 0 si tu les offres)</span>
              <input inputMode="decimal" value={shipping} onChange={(e) => setShipping(e.target.value.replace(/[^\d.,]/g, ""))} maxLength={5} placeholder="0" className="field mt-1.5" />
            </label>
          )}
          <p className="mt-2 text-sm text-ink-soft">L&apos;acheteur paie sur FIGO. L&apos;argent est bloqué, puis versé sur ton compte quand il confirme. Tu reçois tout ton prix : la protection est payée par l&apos;acheteur.</p>
        </fieldset>
      )}

      <label className="block font-semibold">Description <span className="font-normal text-ink-soft">(facultatif)</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} maxLength={3000} placeholder="État, dimensions, raison de la vente" className="field mt-1.5" />
      </label>

      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="h-6 w-6 shrink-0 accent-[#ffe14d]" />
        <span><b>À liquider</b> : je dois m&apos;en séparer vite</span>
      </label>

      {error && <p role="alert" className="rounded-2xl border-2 border-signal p-4">{error}</p>}
      <button disabled={busy || sending > 0} className="btn btn-main w-full text-lg">
        {sending > 0 ? "Envoi des photos…" : busy ? "Un instant…" : listing ? "Enregistrer" : "Publier"}
      </button>
    </form>
  );
}
