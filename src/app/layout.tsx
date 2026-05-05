import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AURUM POS — Restaurant Point of Sale",
  description: "Modern restaurant point of sale system for AURUM fine dining",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
