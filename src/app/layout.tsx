import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Liga Profesional de Peñas 2027",
  description: "La pasión por el asado se juega en la cancha."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
