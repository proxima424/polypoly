/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: "#0A0E17",
          surface: "#111827",
          border: "#1E293B",
          "border-bright": "#334155",
          text: "#E2E8F0",
          muted: "#94A3B8",
          dim: "#64748B",
          green: "#22C55E",
          "green-dim": "#166534",
          red: "#EF4444",
          "red-dim": "#991B1B",
          blue: "#3B82F6",
          orange: "#F59E0B",
          purple: "#A855F7",
          cyan: "#06B6D4",
          command: "#0F172A",
        },
      },
      fontFamily: {
        mono: [
          "JetBrains Mono",
          "Fira Code",
          "SF Mono",
          "Menlo",
          "monospace",
        ],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        xxs: ["0.625rem", { lineHeight: "0.875rem" }],
      },
    },
  },
  plugins: [],
};
