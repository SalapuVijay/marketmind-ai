import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#000000",
        foreground: "#ffffff",
        terminal: {
          green: "#00FF66",
          red: "#FF3B30",
          yellow: "#FFCC00",
          blue: "#00E5FF",
          bg: "#030303",
          panel: "#0D0D0D",
          border: "#1E1E1E",
          active: "#15331C",
          textMuted: "#888888"
        }
      },
      fontFamily: {
        mono: ["var(--font-geist-mono)", "Courier New", "Courier", "monospace"],
      },
      boxShadow: {
        glow: "0 0 10px rgba(0, 255, 102, 0.15)",
        glowRed: "0 0 10px rgba(255, 59, 48, 0.15)",
        panelGlow: "0 4px 30px rgba(0, 0, 0, 0.8)",
      }
    },
  },
  plugins: [],
};
export default config;
