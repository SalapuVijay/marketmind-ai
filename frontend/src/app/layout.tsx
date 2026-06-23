import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketMind AI | Autonomous Financial Research Terminal",
  description: "Bloomberg-style Multi-Agent Autonomous Investment & Trend Research platform. Live technical charts, semantic RAG search, and real-time agent execution logging.",
  keywords: ["financial intelligence", "AI agents", "investment research", "technical indicators", "market analysis"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="min-h-screen bg-black text-white terminal-scanline selection:bg-terminal-green selection:text-black font-mono">
        {children}
      </body>
    </html>
  );
}
