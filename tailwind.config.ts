import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg)",
        foreground: "var(--text-primary)",
        canvas: {
          light: "#f4f7fc",
          dark: "#060b19",
        },
        navy: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#3730a3",
          800: "#14203d",
          900: "#0c1428",
          950: "#060b19",
        },
        brand: {
          indigo: "#4f46e5",
          "indigo-hover": "#4338ca",
          blue: "#2563eb",
          electric: "#38bdf8",
          cyan: "#06b6d4",
          violet: "#7c3aed",
          dark: "#060b19",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "Consolas", "Courier New", "monospace"],
      },
      boxShadow: {
        swiss: "0 1px 3px 0 rgba(11, 18, 36, 0.05), 0 1px 2px 0 rgba(79, 70, 229, 0.04)",
        "swiss-md": "0 8px 24px -6px rgba(79, 70, 229, 0.14), 0 2px 6px -1px rgba(6, 182, 212, 0.08)",
        glow: "0 6px 24px -4px rgba(79, 70, 229, 0.42)",
        "glow-cyan": "0 6px 24px -4px rgba(6, 182, 212, 0.38)",
      },
    },
  },
  plugins: [],
};
export default config;
