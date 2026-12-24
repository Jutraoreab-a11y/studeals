"use client";
import { createClient } from "@/lib/supabase/client";

/** Ferme la session puis ouvre l'accueil public (chargement complet : plus rien de l'espace ne reste affiché). */
export async function logout() {
  await createClient().auth.signOut().catch(() => undefined);
  window.location.assign("/");
}

/** Appel d'une route de FIGO. Renvoie les données, ou un message d'erreur lisible. */
export async function call<T = { id: string }>(url: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown): Promise<{ data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { window.location.assign("/auth/login"); return { error: "Ta session a expiré." }; }
    return res.ok ? { data } : { error: data.error ?? "Action impossible pour le moment." };
  } catch {
    return { error: "Pas de connexion internet. Réessaie." };
  }
}

/** Réduit la photo (1600 px, JPG) avant l'envoi : plus rapide, et la position GPS cachée dans la photo disparaît. */
export async function sendPhoto(file: File, pour: "annonce" | "profil"): Promise<{ url?: string; error?: string }> {
  let blob: Blob;
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, (pour === "profil" ? 400 : 1600) / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    blob = await new Promise<Blob>((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko()), "image/jpeg", 0.82));
  } catch {
    return { error: `« ${file.name} » n'est pas une photo lisible.` };
  }
  try {
    const res = await fetch(`/api/upload?pour=${pour}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { url: data.url } : { error: data.error ?? "Envoi de la photo impossible." };
  } catch {
    return { error: "Pas de connexion internet. Réessaie." };
  }
}
