import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { RegisterSW } from "@/components/RegisterSW";
import { Toaster } from "@/components/Toaster";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  title: "FIGO : les petites annonces des étudiants",
  description: "Publie ton annonce dans ta ville, ou trouve ce qu'il te faut. Remise en main propre ou par La Poste, paiement bloqué jusqu'à réception.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "FIGO" },
};
export const viewport: Viewport = { themeColor: "#0e0f22", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${bricolage.variable} ${instrument.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <Toaster>{children}</Toaster>
        <RegisterSW />
      </body>
    </html>
  );
}
