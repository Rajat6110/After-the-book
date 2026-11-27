import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F5F1E8",
        "paper-deep": "#ECE6DA",
        ink: "#24231F",
        muted: "#77736A",
        line: "#E2DCCF",
        forest: {
          DEFAULT: "#2D3A2E",
          deep: "#232D24",
        },
        burgundy: "#7A2E2E",
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "Times New Roman", "serif"],
        sans: ["var(--font-inter)", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      fontSize: {
        kicker: ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.14em" }],
      },
      maxWidth: {
        reading: "43.75rem", // 700px — comfortable reading measure
        shelf: "67.5rem", // 1080px
      },
      boxShadow: {
        book: "0 1px 2px rgba(36, 35, 31, 0.08), 0 8px 24px -12px rgba(36, 35, 31, 0.18)",
        "book-hover":
          "0 2px 4px rgba(36, 35, 31, 0.1), 0 16px 32px -12px rgba(36, 35, 31, 0.24)",
      },
      borderRadius: {
        book: "2px",
        btn: "3px",
      },
    },
  },
  plugins: [],
};

export default config;
