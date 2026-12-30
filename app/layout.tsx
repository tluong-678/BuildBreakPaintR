import type { Metadata } from "next";
import localFont from "next/font/local";
import MusicPlayer from "../components/MusicPlayer";
import "./globals.css";

const pixel = localFont({ src: "../public/fonts/PressStart2P-Regular.ttf", variable: "--font-pixel", display: "swap" });
const body = localFont({ src: "../public/fonts/VT323-Regular.ttf", variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Build, Break, Paint!",
  description: "A creative pixel block-building sandbox game.",
  icons: { icon: "/logo.svg" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable}`}>
      <body>{children}<MusicPlayer /></body>
    </html>
  );
}
