import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RedCable",
  description: "Registro de servicios de internet y TV cable",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="bg-stone-50 text-stone-900 antialiased">{children}</body>
    </html>
  );
}
