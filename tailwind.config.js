/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Tokens de marca Carsystem (brand-profile.md)
        marca: {
          primario: "#0F2A44", // azul profundo: confianza técnica
          acento: "#E07A1F",   // naranja: energía de taller
          fondo: "#F7F8FA",
          texto: "#1A1A1A",
        },
      },
      fontFamily: {
        titulo: ["Montserrat", "system-ui", "sans-serif"],
        cuerpo: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
