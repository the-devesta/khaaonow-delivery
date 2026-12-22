/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Default Tailwind line-heights (as tight as 1.11x for text-4xl) are
      // tuned for Latin script and clip the tops/bottoms of Gujarati/Hindi
      // glyphs, whose matras and conjuncts extend further past the
      // baseline. Font sizes are unchanged — only line-height grows to a
      // ~1.5x ratio, which gives Indic scripts room without materially
      // affecting Latin text layout.
      fontSize: {
        xs: ["12px", { lineHeight: "18px" }],
        sm: ["14px", { lineHeight: "21px" }],
        base: ["16px", { lineHeight: "24px" }],
        lg: ["18px", { lineHeight: "27px" }],
        xl: ["20px", { lineHeight: "30px" }],
        "2xl": ["24px", { lineHeight: "36px" }],
        "3xl": ["30px", { lineHeight: "45px" }],
        "4xl": ["36px", { lineHeight: "54px" }],
      },
      // Mirrors theme/tokens.ts — keep the two in sync.
      colors: {
        brand: { DEFAULT: "#C8431A", dark: "#9F3413", soft: "#FBE6DE" },
        ink: { DEFAULT: "#17120E", soft: "#40362F" },
        muted: "#6E6259",
        faint: "#A89C92",
        line: "#EDE6DC",
        canvas: "#FBF7F1",
        surface: "#FFFFFF",
        success: { DEFAULT: "#2B7A39", soft: "#E3F2E5" },
        danger: { DEFAULT: "#B3261E", soft: "#FCE4E2" },
        warning: { DEFAULT: "#9A5B00", soft: "#FDF1D8" },
        info: { DEFAULT: "#2563EB", soft: "#DBEAFE" },
      },
    },
  },
  plugins: [],
};
