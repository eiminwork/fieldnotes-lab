import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./context/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1a120b",
        "ink-light": "#2a1f14",
        "ink-lighter": "#3a2d1e",
        parchment: "#f5e6c8",
        "parchment-dark": "#d4c4a8",
        gold: "#d4a853",
        "gold-dark": "#a87c2e",
        "gold-light": "#e8c878",
        jade: "#5a8a6a",
        "jade-dark": "#3d6a4a",
        crimson: "#8b1e1e",
        "crimson-light": "#c44b4b",
        charcoal: "#2c2420",
        "charcoal-light": "#5c5450",
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', "Georgia", "serif"],
        brush: ['"Ma Shan Zheng"', "cursive"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      animation: {
        "fade-up": "fadeUp 0.5s ease-out forwards",
        shimmer: "shimmer 2s linear infinite",
        "pulse-gold": "pulseGold 2s ease-in-out infinite",
        "ink-wipe": "inkWipe 0.6s ease-in-out forwards",
        "slide-in-right": "slideInRight 0.3s ease-out forwards",
        "slide-in-up": "slideInUp 0.4s ease-out forwards",
        "float": "float 3s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          from: { opacity: "0", transform: "translateY(30px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        pulseGold: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.8" },
        },
        inkWipe: {
          from: { clipPath: "inset(0 100% 0 0)" },
          to: { clipPath: "inset(0 0 0 0)" },
        },
        slideInRight: {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        slideInUp: {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      boxShadow: {
        panel: "0 4px 24px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(196, 167, 71, 0.1)",
        "gold-glow": "0 0 20px rgba(196, 167, 71, 0.3)",
      },
    },
  },
  plugins: [],
};

export default config;