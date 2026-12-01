import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        // Lavender + soft purple palette
        lavender: {
          50: "#faf8ff",
          100: "#f3effe",
          200: "#e9e1fd",
          300: "#d9ccfa",
          400: "#c3abf5",
          500: "#a78bfa",
          600: "#8b6ff0",
          700: "#7c5ce0",
          800: "#6748c4",
          900: "#553aa3",
        },
        primary: {
          50: "#f5f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
          800: "#5b21b6",
          900: "#4c1d95",
        },
        ink: {
          900: "#1e1b2e",
          700: "#3b3554",
          500: "#6b6485",
          400: "#8b84a3",
          300: "#b8b2cc",
          200: "#d9d4e8",
          100: "#eeebf7",
        },
        paper: "#ffffff",
        canvas: "#f7f5fc",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 8px 30px rgba(124, 58, 237, 0.08)",
        card: "0 2px 12px rgba(91, 33, 182, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
