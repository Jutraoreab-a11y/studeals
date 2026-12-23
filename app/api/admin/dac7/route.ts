import { requireAdmin } from "@/lib/admin";
import { jsonError } from "@/lib/api";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

/** Récapitulatif annuel des vendeurs (déclaration DAC7), au format tableur. */
export async function GET(req: Request) {
  if (!(await requireAdmin())) return jsonError("Accès refusé.", 403);
  const year = Number(new URL(req.url).searchParams.get("annee")) || new Date().getFullYear();
  const [{ data, error }, { data: infos }] = await Promise.all([db.rpc("sales_year", { p_year: year }), db.from("seller_tax_info").select("*")]);
  if (error) return jsonError("Récapitulatif indisponible.", 500);
  const extra = ["first_name", "last_name", "birth_date", "address", "postal_code", "city", "country", "tax_id"];
  const cols = ["seller_id", "email", "reportable", "has_tax_info", "goods_count", "goods_amount", "services_count", "services_amount", "fees", "q1", "q2", "q3", "q4"];
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // une cellule ne doit jamais être lue comme une formule
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = ((data ?? []) as Record<string, unknown>[]).map((r) => {
    const i = (infos ?? []).find((x) => x.user_id === r.seller_id) ?? {};
    return [...cols.map((c) => cell(r[c])), ...extra.map((c) => cell((i as Record<string, unknown>)[c]))].join(";");
  });
  return new Response("\uFEFF" + [[...cols, ...extra].join(";"), ...rows].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="figo-dac7-${year}.csv"`, "Cache-Control": "no-store" },
  });
}
