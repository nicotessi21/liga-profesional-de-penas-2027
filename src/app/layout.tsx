import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LPDP | Liga Profesional de Peñas",
  description: "La liga de las peñas. Competencia, comunidad y pasión.",
  icons: {
    icon: "/Gemini_Generated_Image_2f0cb617e8b3c8c7.png",
    shortcut: "/Gemini_Generated_Image_2f0cb617e8b3c8c7.png",
    apple: "/Gemini_Generated_Image_2f0cb617e8b3c8c7.png"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
