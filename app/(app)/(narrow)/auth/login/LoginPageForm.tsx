"use client";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";

/** Page de secours : après connexion (réelle ou démo), on poursuit directement le tunnel. */
export function LoginPageForm({ next }: { next: string }) {
  const router = useRouter();
  return <LoginForm onSuccess={() => { router.replace(next); router.refresh(); }} />;
}
