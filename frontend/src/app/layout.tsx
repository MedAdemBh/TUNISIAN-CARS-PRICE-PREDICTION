import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Karhabti · Tunisian Automotive Valuation",
  description:
    "Minimalist 3D automotive configurator and market valuation experience for Tunisia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" className={geist.variable}>
      <body className="min-h-screen bg-[#FFFFFF] text-[#111111] antialiased">
        {children}
      </body>
    </html>
  );
}
