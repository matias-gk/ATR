import forms from "@tailwindcss/forms";
import animate from "tailwindcss-animate";
import lineClamp from "@tailwindcss/line-clamp";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [forms, animate, lineClamp],
};