import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pine: "#17301F",
        moss: "#2E6B41",
        sprout: "#5FA97A",
        paper: "#F7F8F3",
        mist: "#E3E9DD",
        mandarin: "#E8720C",
        beet: "#8C2F39",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        tag: ["var(--font-tag)", "monospace"],
      },
      boxShadow: {
        crate: "0 1px 0 #E3E9DD, 0 12px 32px -16px rgba(23,48,31,0.25)",
      },
    },
  },
  plugins: [],
};
export default config;
