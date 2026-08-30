import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "SONORÉ 2030 FM — The future of sound",
  description:
    "A cinematic product experience of the SONORÉ 2030 FM radio: precision engineering, champagne-gold detailing, and analogue signal in a luxury instrument.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
