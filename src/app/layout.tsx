import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { site } from "@/config/site";

import "./globals.css";

export const metadata: Metadata = {
  applicationName: site.name,
  description: site.description,
  manifest: "/manifest.webmanifest",
  metadataBase: new URL("http://localhost:3000"),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s · ${site.name}` },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { color: "#f7f7f2", media: "(prefers-color-scheme: light)" },
    { color: "#0d1324", media: "(prefers-color-scheme: dark)" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
