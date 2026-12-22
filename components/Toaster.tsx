"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

const Ctx = createContext<(message: string) => void>(() => {});
/** Petit message en bas de l'écran. */
export const useToast = () => useContext(Ctx);

export function Toaster({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 4000);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center md:bottom-8">
        {msg && <p className="rounded-2xl bg-sticker px-5 py-3 font-semibold shadow-xl">{msg}</p>}
      </div>
    </Ctx.Provider>
  );
}
