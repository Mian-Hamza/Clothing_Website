/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        charcoal: "#171717",
        beige: "#F5F0E8",
        sand: "#C6AD91",
        "sand-dark": "#A88F72",
        "sand-light": "#E3D5C3",
        white: "#FFFFFF",
      },
      fontFamily: {
        display: ['"Playfair Display"', "serif"],
        body: ['"Inter"', "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 40px -10px rgba(23, 23, 23, 0.15)",
      },
      letterSpacing: {
        luxe: "0.25em",
      },
    },
  },
  plugins: [],
};