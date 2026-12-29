import type { Metadata, Viewport } from "next";
import { Figtree, Gabarito } from "next/font/google";
import "./globals.css";

const titulo = Gabarito({ subsets: ["latin"], variable: "--fuente-titulo", display: "swap" });
const texto = Figtree({ subsets: ["latin"], variable: "--fuente-texto", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}`),
  title: { default: "Tertulia · Chat en tiempo real", template: "%s · Tertulia" },
  description: "Chat en tiempo real con reacciones, aviso de lectura y demo sin cuenta. Hecho con Next.js y Firebase por John Delgado.",
  authors: [{ name: "John Delgado", url: "https://jhonned01.dev" }],
  openGraph: { type: "website", locale: "es_CO", siteName: "Tertulia" },
};
export const viewport: Viewport = { themeColor: "#150d1c", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className={`${titulo.variable} ${texto.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
