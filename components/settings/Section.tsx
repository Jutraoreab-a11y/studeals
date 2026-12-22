export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="font-display mb-3 text-2xl font-bold">{title}</h2>
      <div className="divide-y divide-line rounded-3xl bg-white px-5">{children}</div>
    </section>
  );
}
export function Row({ label, sub, action, children }: { label: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0"><div className="font-semibold">{label}</div>{sub && <div className="break-words text-sm text-ink-soft">{sub}</div>}</div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
export const linkBtn = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4 disabled:opacity-50";
export const primary = "btn btn-main";
