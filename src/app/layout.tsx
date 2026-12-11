import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "ScorePulse — Global Multi-Sport Live Scores, World Rankings & Analytics",
  description:
    "Real-time multi-sport scoreboard, official & Elo world rankings across 16+ global sports, head-to-head Monte Carlo predictor, and 3NF DBMS + DSA architecture.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased bg-slate-50 text-slate-900 dark:bg-obsidian-950 dark:text-slate-100 selection:bg-pulse-500/30`}
      >
        {children}
      </body>
    </html>
  );
}
