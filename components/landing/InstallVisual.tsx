/**
 * Visuel « écran d'accueil » à côté des étapes d'installation.
 * Quand la vidéo tutoriel existera, dépose public/pwa-install.mp4 (+ poster)
 * et passe SHOW_VIDEO à true : elle remplacera l'illustration.
 */
const SHOW_VIDEO = false;

const TILE_TONES = ["#c9c3ff", "#9fe7cf", "#ff9ec0", "#ffd7a8", "#bfe3ff", "#e3e5f3", "#ffc4c4", "#d6f5b9"];

export function InstallVisual() {
  return (
    <div className="relative mx-auto w-56 md:w-64">
      <div className="aspect-[9/19] overflow-hidden rounded-[2.6rem] border-[7px] border-white/20 bg-gradient-to-b from-[#3a3c8a] to-[#24255e]">
        {SHOW_VIDEO ? (
          <video
            className="h-full w-full object-cover"
            src="/pwa-install.mp4"
            poster="/pwa-install-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            aria-label="Tutoriel d'installation sur iPhone et Android"
          />
        ) : (
          <div className="flex h-full flex-col px-5 pt-10" aria-hidden>
            <p className="text-center text-3xl font-light text-white/90">20:38</p>
            <div className="mt-8 grid grid-cols-4 gap-x-3 gap-y-5">
              {TILE_TONES.map((t, i) => (
                <span key={i} className="aspect-square rounded-[0.9rem] opacity-80" style={{ background: t }} />
              ))}
              <span className="relative col-start-2 flex flex-col items-center">
                <span className="grid aspect-square w-full place-items-center rounded-[0.9rem] bg-sticker shadow-[0_0_0_3px_#fff]">
                  <span className="font-display text-xl font-extrabold text-[#1a1b4b]">s</span>
                </span>
                <span className="mt-1 text-[10px] font-semibold text-white">Studeals</span>
              </span>
            </div>
            <div className="mt-auto mb-4 grid grid-cols-4 gap-3 rounded-[1.4rem] bg-white/15 p-2.5">
              {TILE_TONES.slice(0, 4).map((t, i) => (
                <span key={i} className="aspect-square rounded-[0.8rem] opacity-80" style={{ background: t }} />
              ))}
            </div>
          </div>
        )}
      </div>
      <span className="absolute -right-6 top-[46%] rotate-6 rounded-xl bg-sticker px-3 py-1.5 text-sm font-bold text-[#1a1b4b] shadow-[3px_3px_0_#000]">
        Ajoutée en 20 s
      </span>
    </div>
  );
}
