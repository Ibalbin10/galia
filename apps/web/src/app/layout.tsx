import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Galia - Coach digital de parejas",
  description:
    "Un espacio donde escucharse, entenderse y trabajar la relacion.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
