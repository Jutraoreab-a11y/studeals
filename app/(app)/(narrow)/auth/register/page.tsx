import { redirect } from "next/navigation";

/** /auth/register renvoie vers le formulaire unique (onglet « S'inscrire » disponible). */
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  redirect(`/auth/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
}
