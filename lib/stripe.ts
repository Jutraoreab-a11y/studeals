import "server-only";
import Stripe from "stripe";
import { editeurComplet } from "@/lib/editeur";

const key = process.env.STRIPE_SECRET_KEY || "";
// Banc d'essai local : un faux Stripe, jamais utilisable avec une vraie clé.
const bench = key === "sk_test_banc" ? new URL(process.env.STRIPE_BENCH_URL || "http://127.0.0.1:4998") : null;

export const stripe = new Stripe(key || "sk_test_cle_absente", {
  appInfo: { name: "FIGO" },
  maxNetworkRetries: 2,
  timeout: 20_000,
  ...(bench ? { host: bench.hostname, port: Number(bench.port), protocol: "http" as const } : {}),
});

/** Les achats s'ouvrent quand l'interrupteur est mis, la clé présente et l'identité légale complète. */
export const paymentsOpen = () => (!!bench && process.env.PAYMENTS_OPEN !== "0") || (process.env.PAYMENTS_OPEN === "1" && !!key && editeurComplet);
/** Avant l'ouverture, seuls les comptes d'essai (users.pay_test) peuvent payer et être payés pour de vrai, entre eux. */
export const canPay = (me: { pay_test: boolean }) => paymentsOpen() || (me.pay_test && !!key);
export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
