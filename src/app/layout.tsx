import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LPDP | Liga Profesional de Peñas",
  description: "La liga de las peñas. Tradición, fútbol y pasión.",
  icons: {
    icon: "/lpdp-app-icon.svg",
    shortcut: "/lpdp-app-icon.svg",
    apple: "/lpdp-app-icon.svg"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
