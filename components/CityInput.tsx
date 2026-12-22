"use client";
import { useEffect, useId, useRef, useState } from "react";

/** Champ ville : on tape quelques lettres, on choisit parmi toutes les communes de France. */
export function CityInput({ name, value, onChange, placeholder = "Ville", label, className = "field" }: {
  name?: string; value: string; onChange: (v: string) => void; placeholder?: string; label: string; className?: string;
}) {
  const id = useId();
  const [list, setList] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current || value.trim().length < 2) { setList([]); return; }
    const stop = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/villes?q=${encodeURIComponent(value)}`, { signal: stop.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((l: string[]) => { setList(l); setActive(-1); setOpen(true); })
        .catch(() => undefined);
    }, 180);
    return () => { clearTimeout(t); stop.abort(); };
  }, [value]);

  function pick(city: string) { typed.current = false; onChange(city); setOpen(false); setList([]); }
  function key(e: React.KeyboardEvent) {
    if (!open || !list.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % list.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? list.length - 1 : a - 1)); }
    if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(list[active]); }
    if (e.key === "Escape") setOpen(false);
  }

  const shown = open && list.length > 0;
  return (
    <div className="relative">
      <input
        name={name} value={value} placeholder={placeholder} aria-label={label} className={className} maxLength={80} autoComplete="off"
        role="combobox" aria-expanded={shown} aria-controls={id} aria-autocomplete="list" aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        onChange={(e) => { typed.current = true; onChange(e.target.value); }} onKeyDown={key} onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      <ul id={id} role="listbox" aria-label="Villes proposées" hidden={!shown} className="absolute inset-x-0 top-full z-40 mt-1 max-h-72 overflow-auto rounded-2xl border-2 border-line bg-white p-1.5 shadow-2xl">
        {list.map((c, i) => (
          <li key={c} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(c); }}
            className={`cursor-pointer rounded-xl px-3 py-3 ${i === active ? "bg-paper" : "hover:bg-paper"}`}>{c}</li>
        ))}
      </ul>
    </div>
  );
}
