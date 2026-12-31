import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { RegisterSW } from "@/components/RegisterSW";
import { Toaster } from "@/components/Toaster";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", display: "swap" });

const title = "FIGO : petites annonces et corrections pour étudiants";
const description = "Achète et vends entre étudiants dans ta ville : l'argent reste bloqué jusqu'à la réception. Et fais corriger tes copies d'examen avec Teach.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title, description,
  openGraph: { title, description, siteName: "FIGO", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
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
