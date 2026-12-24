"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as Carte } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/Toaster";
import { call } from "@/lib/auth-client";
import { CATEGORIES, zoneOf, type Lieu, type Soir } from "@/lib/soir";

const EMPTY: Soir = { dots: [], places: {}, me: { ici: null, vais: [], visible: false } };
const YELLOW = "#ffe14d";
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const points = (list: { at: [number, number]; props?: Record<string, unknown> }[]) => ({
  type: "FeatureCollection" as const,
  features: list.map((p) => ({ type: "Feature" as const, geometry: { type: "Point" as const, coordinates: p.at }, properties: p.props ?? {} })),
});

export function CarteSoir() {
  const toast = useToast();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<Carte | null>(null);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [lieux, setLieux] = useState<Lieu[]>([]);
  const [soir, setSoir] = useState<Soir>(EMPTY);
  const [cat, setCat] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const byId = useMemo(() => new Map(lieux.map((l) => [l[0], l])), [lieux]);
  const index = useMemo(() => lieux.map((l) => plain(`${l[1]} ${l[5]}`)), [lieux]);
  const found = useMemo(() => {
    const q = plain(query.trim());
    if (q.length < 2) return [];
    const out: Lieu[] = [];
    for (let i = 0; i < lieux.length && out.length < 8; i++) if ((cat === null || lieux[i][2] === cat) && index[i].includes(q)) out.push(lieux[i]);
    return out;
  }, [query, cat, lieux, index]);

  const refresh = useCallback(async () => {
    const { data } = await call<Soir>("/api/soir", "GET");
    if (data) setSoir(data);
  }, []);

  useEffect(() => {
    fetch("/lieux-paris.json").then((r) => (r.ok ? r.json() : Promise.reject())).then(setLieux).catch(() => setBroken(true));
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 30_000);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    let dead = false;
    (async () => {
      const lib = (await import("maplibre-gl")).default;
      if (dead || !box.current) return;
      const m = new lib.Map({
        container: box.current, style: "https://tiles.openfreemap.org/styles/dark", center: [2.3488, 48.8584], zoom: 12.2, minZoom: 10.5,
        maxBounds: [[2.1, 48.75], [2.6, 48.97]], dragRotate: false, pitchWithRotate: false, attributionControl: { compact: false },
      });
      map.current = m;
      m.touchZoomRotate.disableRotation();
      m.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
      m.on("load", () => {
        for (const l of m.getStyle().layers) { // noms de rues et de quartiers en français
          if (l.type === "symbol" && JSON.stringify(l.layout?.["text-field"] ?? "").includes("name")) m.setLayoutProperty(l.id, "text-field", ["coalesce", ["get", "name:fr"], ["get", "name"]]);
        }
        m.addSource("lieux", { type: "geojson", data: points([]), cluster: true, clusterRadius: 48, clusterMaxZoom: 14 });
        m.addSource("choix", { type: "geojson", data: points([]) });
        m.addSource("gens", { type: "geojson", data: points([]) });
        m.addLayer({ id: "groupes", type: "circle", source: "lieux", filter: ["has", "point_count"], paint: { "circle-color": "#30335c", "circle-stroke-color": "#a8abd4", "circle-stroke-width": 1, "circle-radius": ["step", ["get", "point_count"], 13, 50, 17, 300, 23] } });
        m.addLayer({ id: "groupes-n", type: "symbol", source: "lieux", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Regular"], "text-size": 12 }, paint: { "text-color": "#f3f3ff" } });
        m.addLayer({ id: "lieux", type: "circle", source: "lieux", filter: ["!", ["has", "point_count"]], paint: { "circle-color": ["get", "c"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 4, 17, 8], "circle-stroke-color": "#0e0f22", "circle-stroke-width": 1.5 } });
        m.addLayer({ id: "noms", type: "symbol", source: "lieux", minzoom: 15.5, filter: ["!", ["has", "point_count"]], layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-max-width": 9 }, paint: { "text-color": "#f3f3ff", "text-halo-color": "#0e0f22", "text-halo-width": 1.5 } });
        m.addLayer({ id: "choix", type: "circle", source: "choix", paint: { "circle-opacity": 0, "circle-radius": 15, "circle-stroke-color": "#f3f3ff", "circle-stroke-width": 2.5 } });
        m.addLayer({ id: "halo", type: "circle", source: "gens", paint: { "circle-color": YELLOW, "circle-opacity": 0.22, "circle-radius": 17 } });
        m.addLayer({ id: "gens", type: "circle", source: "gens", paint: { "circle-color": YELLOW, "circle-radius": 7, "circle-stroke-color": "#0e0f22", "circle-stroke-width": 2 } });
        m.on("click", (e) => {
          const near: [[number, number], [number, number]] = [[e.point.x - 8, e.point.y - 8], [e.point.x + 8, e.point.y + 8]];
          const f = m.queryRenderedFeatures(near, { layers: ["gens", "lieux", "groupes"] })
            .find((x) => x.layer.id !== "gens" || x.properties.id);
          if (!f) return;
          if (f.layer.id === "groupes") {
            const at = (f.geometry as unknown as { coordinates: [number, number] }).coordinates;
            m.getSource<GeoJSONSource>("lieux")!.getClusterExpansionZoom(f.properties.cluster_id).then((zoom) => m.easeTo({ center: at, zoom }));
          } else setChosen(f.properties.id);
        });
        for (const id of ["lieux", "groupes"]) {
          m.on("mouseenter", id, () => { m.getCanvas().style.cursor = "pointer"; });
          m.on("mouseleave", id, () => { m.getCanvas().style.cursor = ""; });
        }
        setReady(true);
      });
    })().catch(() => setBroken(true));
    return () => { dead = true; map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    map.current?.getSource<GeoJSONSource>("lieux")?.setData(points(lieux.filter((l) => cat === null || l[2] === cat)
      .map((l) => ({ at: [l[3], l[4]], props: { id: l[0], n: l[1], c: CATEGORIES[l[2]].color } }))));
  }, [ready, lieux, cat]);

  useEffect(() => {
    if (!ready) return;
    const here = Object.entries(soir.places).filter(([, n]) => n.ici > 0).flatMap(([id]) => { const l = byId.get(id); return l ? [{ at: [l[3], l[4]] as [number, number], props: { id } }] : []; });
    map.current?.getSource<GeoJSONSource>("gens")?.setData(points([...soir.dots.map((at) => ({ at })), ...here]));
  }, [ready, soir, byId]);

  const place = chosen ? byId.get(chosen) : undefined;
  useEffect(() => {
    if (!ready) return;
    map.current?.getSource<GeoJSONSource>("choix")?.setData(points(place ? [{ at: [place[3], place[4]] }] : []));
  }, [ready, place]);

  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true);
    const { data, error } = await call<Soir>("/api/soir", "POST", body);
    setBusy(false);
    if (data) setSoir(data);
    toast(error ?? done);
  }

  function locate() {
    if (!navigator.geolocation) return toast("Ton navigateur ne donne pas la position.");
    setBusy(true);
    navigator.geolocation.getCurrentPosition((p) => {
      const zone = zoneOf(p.coords.longitude, p.coords.latitude); // arrondi ici : la position exacte ne quitte pas le téléphone
      if (!zone) { setBusy(false); return toast("La carte ne couvre que Paris pour l'instant."); }
      map.current?.easeTo({ center: zone, zoom: 14.5 });
      send({ action: "position", lng: zone[0], lat: zone[1] }, "Ton point jaune est sur la carte pendant une heure.");
    }, () => { setBusy(false); toast("Position refusée. Autorise la localisation dans ton navigateur."); }, { maximumAge: 60_000, timeout: 15_000 });
  }

  function pick(l: Lieu) {
    setChosen(l[0]); setQuery("");
    map.current?.easeTo({ center: [l[3], l[4]], zoom: 16.5 });
  }

  const n = place ? soir.places[place[0]] ?? { ici: 0, vais: 0 } : { ici: 0, vais: 0 };
  const isHere = !!place && soir.me.ici === place[0], going = !!place && soir.me.vais.includes(place[0]);
  const shown = soir.me.visible || !!soir.me.ici;
  const chip = (on: boolean) => `flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 font-semibold ${on ? "border-ink bg-white" : "border-line text-ink-soft"}`;

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Catégories">
        <button className={chip(cat === null)} aria-pressed={cat === null} onClick={() => setCat(null)}>Tout</button>
        {CATEGORIES.map((c, i) => (
          <button key={c.label} className={chip(cat === i)} aria-pressed={cat === i} onClick={() => setCat(cat === i ? null : i)}>
            <span aria-hidden className="size-3 rounded-full" style={{ background: c.color }} />{c.label}
          </button>
        ))}
      </div>
      <div className="relative z-10">
        <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un bar, un restaurant, une rue" aria-label="Chercher un endroit à Paris" />
        {query.trim().length >= 2 && (
          <ul className="absolute inset-x-0 top-full mt-2 max-h-80 divide-y divide-line overflow-y-auto rounded-2xl border-2 border-line bg-white">
            {found.map((l) => (
              <li key={l[0]}><button onClick={() => pick(l)} className="block min-h-12 w-full px-4 py-2.5 text-left"><b className="block">{l[1]}</b><span className="text-sm text-ink-soft">{[CATEGORIES[l[2]].one, l[5]].filter(Boolean).join(", ")}</span></button></li>
            ))}
            {!found.length && <li className="px-4 py-3 text-ink-soft">{lieux.length ? "Aucun endroit trouvé." : "Chargement des endroits…"}</li>}
          </ul>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_20rem]">
        <div className="relative h-[56vh] min-h-80 overflow-hidden rounded-3xl bg-white md:h-[70vh]">
          <div ref={box} className="carte-soir h-full w-full" role="region" aria-label="Carte de Paris" />
          {!ready && <p className="absolute inset-0 grid place-items-center p-6 text-center text-ink-soft">{broken ? "La carte ne s'affiche pas ici. Utilise la recherche au-dessus." : "Chargement de la carte…"}</p>}
        </div>
        <div className="space-y-4">
          {place ? (
            <section className="card space-y-4" aria-live="polite">
              <div><h2 className="font-display break-words text-2xl font-bold">{place[1]}</h2><p className="text-ink-soft">{[CATEGORIES[place[2]].one, place[5]].filter(Boolean).join(", ")}</p></div>
              <p>{n.ici + n.vais === 0 ? "Personne ne s'est encore annoncé." : [n.ici && `${n.ici} sur place`, n.vais && `${n.vais} en route`].filter(Boolean).join(", ")}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button disabled={busy || isHere} aria-pressed={going} className={`btn ${going ? "btn-main" : "btn-line"}`} onClick={() => send({ action: going ? "annuler" : "vais", place: place[0] }, going ? "C'est annulé." : "C'est noté, sans ton nom.")}>J&apos;y vais</button>
                <button disabled={busy} aria-pressed={isHere} className={`btn ${isHere ? "btn-main" : "btn-line"}`} onClick={() => send({ action: isHere ? "annuler" : "ici", place: place[0] }, isHere ? "Ton point est retiré." : "Ton point jaune est ici pendant 3 heures.")}>J&apos;y suis</button>
              </div>
            </section>
          ) : <p className="card text-ink-soft">Touche un endroit sur la carte, puis dis si tu y vas ou si tu y es.</p>}
          <section className="card space-y-3">
            {shown ? <button disabled={busy} onClick={() => send({ action: "masquer" }, "Ton point est retiré.")} className="btn btn-line w-full">Retirer mon point</button>
              : <button disabled={busy} onClick={locate} className="btn btn-main w-full">Activer ma localisation</button>}
            <p className="text-sm text-ink-soft">{soir.me.ici ? "Ton point est sur l'endroit choisi, sans nom. Il disparaît au bout de 3 heures." : "Ton point est placé à 200 m près, sans nom. Il disparaît au bout d'une heure."}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
