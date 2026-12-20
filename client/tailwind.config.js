export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { teal: { DEFAULT: "#0F5257" }, forest: "#0B3B2E", mustard: "#E0A526", cream: "#F6EBD3", ivory: "#FBF5E6", maroon: "#7A1F2B", ink: "#2A1A14" },
    fontFamily: { display: ["'Rozha One'", "Georgia", "serif"], body: ["Mukta", "system-ui", "sans-serif"] },
  } },
};
