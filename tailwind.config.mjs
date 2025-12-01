/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#020617",
        surface: "#020617",
        surfaceElevated: "#020617",
        accent: {
          DEFAULT: "#22c55e",
          soft: "rgba(34, 197, 94, 0.12)"
        }
      },
      boxShadow: {
        soft: "0 18px 60px rgba(15,23,42,0.65)"
      },
      borderRadius: {
        xl: "1.25rem",
        "2xl": "1.75rem"
      }
    }
  },
  plugins: []
};

export default config;


