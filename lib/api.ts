import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Réponse des routes réelles (paiement, Stripe, compte) face à une session de démo. */
export function demoBlocked() {
  return jsonError("Mode démo : cette action nécessite un vrai compte Studeals.", 403);
}
