import { interne, effacerDossiers } from "@/lib/fadmin";

export const dynamic = "force-dynamic";
const traiter = (req: Request) => interne(req, { app: "figo", effacerFichiers: effacerDossiers(["listings", "avatars"]) });
export { traiter as GET, traiter as POST, traiter as DELETE };
