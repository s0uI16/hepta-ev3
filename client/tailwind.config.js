/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        concreto: { 950: "#151310", 900: "#1C1916", 800: "#28241F", 700: "#3A342C" },
        hueso: "#F1EAE0",
        opaco: "#A69A8B",
        oxido: { DEFAULT: "#E15A0F", 600: "#C24C0C" },
        acceso: "#4E9E6E",
        alerta: "#E4614A",
        aviso: "#D9A441",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'IBM Plex Sans'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      backgroundImage: {
        pegboard: "radial-gradient(circle, rgba(241,234,224,0.08) 1px, transparent 1px)",
      },
      backgroundSize: { "pegboard-tam": "22px 22px" },
      minWidth: { tabla: "36rem" },
    },
  },
  plugins: [],
};
