import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  axes: ["SOFT", "WONK", "opsz"],
});

export const metadata: Metadata = {
  title: "Galia — Coach digital de parejas",
  description:
    "Reconecta con tu pareja, un día a la vez. Check-ins emocionales diarios, preguntas para profundizar y insights para entenderos mejor.",
  openGraph: {
    title: "Galia — Coach digital de parejas",
    description:
      "Reconecta con tu pareja, un día a la vez. Check-ins emocionales diarios, preguntas para profundizar y insights para entenderos mejor.",
    type: "website",
    locale: "es_ES",
    siteName: "Galia",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Galia" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Galia — Coach digital de parejas",
    description:
      "Reconecta con tu pareja, un día a la vez. Check-ins emocionales diarios, preguntas para profundizar y insights para entenderos mejor.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={`${outfit.variable} ${fraunces.variable} font-sans`}>
        {children}
      </body>
    </html>
  );
}
