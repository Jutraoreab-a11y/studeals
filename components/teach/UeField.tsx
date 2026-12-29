"use client";
import { useState } from "react";
import { UES, ueLabel } from "@/lib/teach/commun";

const known = (v: string) => UES.some((g) => g.items.some(([c]) => c === v));
/** Matière choisie dans la liste, ou écrite librement. */
export function UeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [free, setFree] = useState(value !== "" && !known(value));
  return (
    <div>
      <label className="font-semibold">Matière
        <select required className="field mt-1.5 font-normal" value={free ? "autre" : value} onChange={(e) => { const f = e.target.value === "autre"; setFree(f); onChange(f ? "" : e.target.value); }}>
          <option value="" disabled>Choisis une matière</option>
          {UES.map((g) => <optgroup key={g.group} label={g.group}>{g.items.map(([c]) => <option key={c} value={c}>{ueLabel(c)}</option>)}</optgroup>)}
          <option value="autre">Autre matière</option>
        </select>
      </label>
      {free && <input required minLength={2} maxLength={40} className="field mt-2.5" placeholder="Nom de la matière" aria-label="Nom de la matière" value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}
