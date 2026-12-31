import { ImageResponse } from "next/og";

export const alt = "FIGO : achète entre étudiants, le vendeur est payé quand tu as l'objet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0e0f22", color: "#f3f3ff", padding: 72 }}>
      <div style={{ display: "flex", alignSelf: "flex-start", background: "#ffe14d", color: "#14152b", borderRadius: 28, padding: "10px 32px", fontSize: 56 }}>figo</div>
      <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, maxWidth: 1000 }}>Achète entre étudiants. Le vendeur est payé quand tu as l&apos;objet.</div>
      <div style={{ display: "flex", fontSize: 32, color: "#a8abd4" }}>Petites annonces et correction de copies</div>
    </div>, size);
}
