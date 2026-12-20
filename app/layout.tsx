import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "A.E.G.I.S. | Threat Intelligence",
  description:
    "A defensive threat-intelligence workspace for evidence-led investigations.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
