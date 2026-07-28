import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";

import { assetPath } from "@/lib/assetPath";

import "./globals.css";

export const metadata: Metadata = {
  title: "MINERAL UNIVERSE | From Earth to Wrist",
  description:
    "An eight-chapter cinematic journey from planetary matter to personal memory.",
  openGraph: {
    description:
      "An eight-chapter cinematic journey from planetary matter to personal memory.",
    siteName: "MINERAL UNIVERSE",
    title: "MINERAL UNIVERSE | From Earth to Wrist",
    type: "website",
  },
  twitter: {
    card: "summary",
    description:
      "An eight-chapter cinematic journey from planetary matter to personal memory.",
    title: "MINERAL UNIVERSE | From Earth to Wrist",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e3eaed",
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
      <body>{children}</body>
    </html>
  );
}
