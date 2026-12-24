"use client";
import { useId, useState } from "react";

/** Petit (i) : un appui affiche l'explication juste en dessous. */
export function InfoTip({ label, title, children }: { label: string; title: React.ReactNode; children: React.ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="flex items-center gap-1.5">
        {title}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} aria-label={label}
          className="grid h-11 w-11 shrink-0 place-items-center">
          <span aria-hidden className={`grid h-6 w-6 place-items-center rounded-full border-2 text-sm font-bold ${open ? "border-sticker text-sticker" : "border-ink-soft text-ink-soft"}`}>i</span>
        </button>
      </div>
      <p id={id} hidden={!open} className="rounded-2xl border-2 border-line p-3 text-sm">{children}</p>
    </div>
  );
}
