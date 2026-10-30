"use client";
import { useRouter } from "next/navigation";
import { CITIES } from "@/lib/city";
import { useSetCity } from "@/lib/use-set-city";

/** Choisit la ville puis ouvre ses trouvailles. */
export function CityLinks() {
  const router = useRouter();
  const { setCity } = useSetCity();
  return (
    <ul className="space-y-2">
      {CITIES.map((c) => (
        <li key={c.slug}>
          <button
            onClick={async () => { await setCity(c.slug); router.push("/marketplace"); }}
            className="text-left text-white/80 underline-offset-4 hover:text-white hover:underline"
          >
            {c.name}
          </button>
        </li>
      ))}
      <li className="text-white/45">Lyon, Bordeaux : bientôt</li>
    </ul>
  );
}
