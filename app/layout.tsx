import type { Metadata, Viewport } from "next";
import { Barlow, Instrument_Serif } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";

import { assetPath } from "@/lib/assetPath";

import "./globals.css";

const bodyFont = Barlow({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["300", "400", "500", "600"],
});

const displayFont = Instrument_Serif({
  display: "swap",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
  weight: "400",
});

export const metadata: Metadata = {
  title: "MINERAL UNIVERSE | From Earth to Wrist",
  description:
    "An editorial material study from planetary matter to a wearable mineral object.",
  openGraph: {
    description:
      "An editorial material study from planetary matter to a wearable mineral object.",
    siteName: "MINERAL UNIVERSE",
    title: "MINERAL UNIVERSE | From Earth to Wrist",
    type: "website",
  },
  twitter: {
    card: "summary",
    description:
      "An editorial material study from planetary matter to a wearable mineral object.",
    title: "MINERAL UNIVERSE | From Earth to Wrist",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#03070c",
};

const assetVariables = {
  "--asset-field-note-desktop": `url("${assetPath(
    "/media/field-note-02-desktop-restored.webp",
  )}")`,
  "--asset-field-note-mobile": `url("${assetPath(
    "/media/field-note-02-mobile-bg.png",
  )}")`,
  "--asset-light-note-desktop": `url("${assetPath(
    "/media/light-note-03-desktop-restored.webp",
  )}")`,
  "--asset-mineral-hero-frame": `url("${assetPath(
    "/media/mineral-hero-first-frame-restored.webp",
  )}")`,
} as CSSProperties;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" style={assetVariables}>
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        {children}
      </body>
    </html>
  );
}
