const TONES = ["#ffe14d", "#ff9ec0", "#9fe7cf", "#c9c3ff"];

/** Photo de profil, ou initiale sur fond coloré. */
export function Avatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  return (
    <span aria-hidden className="inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-extrabold text-night"
      style={{ width: size, height: size, background: TONES[(name.charCodeAt(0) || 0) % TONES.length], fontSize: size * 0.44 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : (name[0] ?? "?").toUpperCase()}
    </span>
  );
}
