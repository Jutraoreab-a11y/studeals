import { LoginForm } from "@/components/LoginForm";
import { safeNext } from "@/lib/profile";

export const metadata = { title: "Connexion | FIGO" };

const ERRORS: Record<string, string> = {
  lien: "Ce lien a expiré ou a été ouvert sur un autre appareil. Connecte-toi, ou demande un nouveau code.",
  google: "La connexion avec Google n'a pas abouti. Réessaie.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; mode?: string }> }) {
  const { next, error, mode } = await searchParams;
  return (
    <div className="mx-auto max-w-md pt-6 md:pt-12">
      <h1 className="font-display text-4xl font-extrabold">{mode === "inscription" ? "Crée ton compte" : "Content de te voir"}</h1>
      {error && ERRORS[error] && <p role="alert" className="mt-4 rounded-2xl border-2 border-signal p-4">{ERRORS[error]}</p>}
      <LoginForm key={mode} next={safeNext(next)} register={mode === "inscription"} />
    </div>
  );
}
