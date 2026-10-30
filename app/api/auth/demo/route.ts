import { NextResponse } from "next/server";
import { DEMO_COOKIE, DEMO_MAX_AGE, demoAuthEnabled, demoNameFrom, encodeDemo } from "@/lib/demo-auth";

/** Ouvre une session de démo (aucun compte réel n'est créé). */
export async function POST(req: Request) {
  if (!demoAuthEnabled()) return NextResponse.json({ error: "Mode démo désactivé." }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { name?: string; email?: string; phone?: string };
  const email = typeof body.email === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email.trim())
    ? body.email.trim().toLowerCase()
    : null;
  const name = demoNameFrom({ name: body.name, email: email ?? undefined });

  const res = NextResponse.json({ ok: true, demo: true, name });
  res.cookies.set(DEMO_COOKIE, encodeDemo({ name, email }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEMO_MAX_AGE,
  });
  return res;
}

/** Ferme la session de démo. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DEMO_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
