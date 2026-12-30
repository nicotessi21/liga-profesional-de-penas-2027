import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LPDP | Liga Profesional de Peñas",
  description: "La liga de las peñas. Competencia, comunidad y pasión.",
  icons: {
    icon: "/lpdp-crest.svg",
    shortcut: "/lpdp-crest.svg",
    apple: "/lpdp-crest.svg"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
