"use client";
import { useId, useState } from "react";
import { CATEGORIES, norm } from "@/lib/listings";

/** Champ catégorie : on cherche dans la liste, ou on écrit la sienne. */
export function CategoryInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const q = typed ? norm(value.trim()) : "";
  const list: string[] = CATEGORIES.filter((c) => norm(c).includes(q));
  const known = CATEGORIES.some((c) => norm(c) === norm(value.trim()));

  function pick(c: string) { onChange(c); setTyped(false); setOpen(false); setActive(-1); }
  function key(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (list.length) setActive((a) => (e.key === "ArrowDown" ? (a + 1) % list.length : a <= 0 ? list.length - 1 : a - 1));
    }
    if (e.key === "Enter" && open) { e.preventDefault(); if (active >= 0 && list[active]) pick(list[active]); else setOpen(false); }
  }

  return (
    <div className="relative">
      <input value={value} maxLength={40} placeholder="Cherche ou écris ta catégorie" aria-label="Catégorie" autoComplete="off" className="field"
        role="combobox" aria-expanded={open && list.length > 0} aria-controls={id} aria-autocomplete="list" aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={key}
        onChange={(e) => { setTyped(true); setOpen(true); setActive(-1); onChange(e.target.value); }} />
      <ul id={id} role="listbox" aria-label="Catégories proposées" hidden={!open || !list.length} className="absolute inset-x-0 top-full z-40 mt-1 max-h-72 overflow-auto rounded-2xl border-2 border-line bg-white p-1.5 shadow-2xl">
        {list.map((c, i) => (
          <li key={c} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(c); }}
            className={`cursor-pointer rounded-xl px-3 py-3 ${i === active ? "bg-paper" : "hover:bg-paper"}`}>{c}</li>
        ))}
      </ul>
      {value.trim().length >= 2 && !known && <p className="mt-1.5 text-sm text-ink-soft">Ta propre catégorie : « {value.trim()} »</p>}
    </div>
  );
}
