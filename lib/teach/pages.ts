/** Transforme photos et PDF en pages JPG sur l'appareil : plus léger, et la position GPS des photos disparaît. */
const SIDE = 1800;
const toJpeg = (c: HTMLCanvasElement) => new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("page"))), "image/jpeg", 0.8));
function blank(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w); c.height = Math.round(h);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  return { c, ctx };
}

export async function toPages(file: File, room: number): Promise<{ pages: Blob[]; cut: boolean }> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, SIDE / Math.max(img.width, img.height));
    const { c, ctx } = blank(img.width * k, img.height * k);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return { pages: [await toJpeg(c)], cut: false };
  }
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages: Blob[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, room); n++) {
      const page = await doc.getPage(n);
      const size = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: SIDE / Math.max(size.width, size.height) });
      const { c } = blank(viewport.width, viewport.height);
      await page.render({ canvas: c, viewport }).promise;
      pages.push(await toJpeg(c));
    }
    return { pages, cut: doc.numPages > room };
  } finally { await task.destroy(); }
}
