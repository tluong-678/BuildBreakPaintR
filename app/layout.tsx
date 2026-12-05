import type { Metadata } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-pixel", display: "swap" });
const body = VT323({ weight: "400", subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Build, Break, Paint!",
  description: "A creative pixel block-building sandbox game.",
  icons: { icon: "/logo.svg" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable}`}>
      <body><LangProvider>{children}</LangProvider></body>
    </html>
  );
}
