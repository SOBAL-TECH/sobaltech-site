/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Sobaltech brand — logo blue, indigo and purple palette
        brand: {
          50:  "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#9aaeff",
          400: "#647ff2",
          500: "#2f55e7",
          600: "#2848d7",
          700: "#203ab7",
          800: "#1b2f91",
          900: "#18266f",
          950: "#111a46",
        },
        indigo: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#9aaeff",
          400: "#647ff2",
          500: "#2f55e7",
          600: "#2848d7",
          700: "#203ab7",
          800: "#1b2f91",
          900: "#18266f",
          950: "#111a46",
        },
        violet: {
          50: "#f1efff",
          100: "#e5e1ff",
          200: "#cec8ff",
          300: "#aaa0f5",
          400: "#7b6de3",
          500: "#4b3bcb",
          600: "#422fb9",
          700: "#3825a4",
          800: "#2d1d84",
          900: "#241766",
          950: "#17103f",
        },
        purple: {
          50: "#f7f0ff",
          100: "#eee0ff",
          200: "#dfc4ff",
          300: "#c195f4",
          400: "#9558dc",
          500: "#6b2bc5",
          600: "#5e22b2",
          700: "#501b99",
          800: "#411675",
          900: "#34125c",
          950: "#210b3c",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: [
          'var(--font-sora, "Sora")',
          "Outfit",
          "Montserrat",
          "system-ui",
          "sans-serif",
        ],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "gradient-x": {
          "0%, 100%": { "background-position": "left center" },
          "50%": { "background-position": "right center" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out",
        shimmer: "shimmer 3s ease infinite",
        "gradient-x": "gradient-x 4s ease infinite",
        float: "float 4s ease-in-out infinite",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "brand-gradient":
          "linear-gradient(135deg, #2f55e7 0%, #4b3bcb 52%, #6b2bc5 100%)",
        "dark-gradient":
          "linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #0f0f23 100%)",
      },
      boxShadow: {
        glow: "0 0 40px rgba(47, 85, 231, 0.15)",
        "glow-lg": "0 0 80px rgba(75, 59, 203, 0.2)",
        "card-hover": "0 20px 60px rgba(0, 0, 0, 0.15)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
