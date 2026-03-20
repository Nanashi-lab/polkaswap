import type { Metadata } from "next";
import { Syne, Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { headers } from "next/headers";
import Navbar from "@/components/layout/Navbar";
import Background from "@/components/layout/Background";
import Web3Provider from "@/contexts/Web3Provider";
import NetworkBanner from "@/components/layout/NetworkBanner";


const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const outfit = Outfit({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PolkSwap AI",
  description: "AI-powered token swap DEX on Polkadot Hub",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headersObj = await headers();
  const cookies = headersObj.get("cookie");

  return (
    <html lang="en" className="dark">
      <body
        className={`${syne.variable} ${outfit.variable} ${jetbrainsMono.variable} bg-[#06060b] text-white antialiased`}
        style={{ fontFamily: "var(--font-body), system-ui, sans-serif" }}
      >
        <Web3Provider cookies={cookies}>
          <Background />
          <Navbar />
          <NetworkBanner />
          <main className="relative z-10 mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
            {children}
          </main>
        </Web3Provider>
      </body>
    </html>
  );
}
