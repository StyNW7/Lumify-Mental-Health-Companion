/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Dark mode follows <html data-theme="dark">, set by ThemeContext.
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        background: 'rgb(var(--c-background) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        cream: {
          DEFAULT: 'rgb(var(--c-cream) / <alpha-value>)',
          deep: 'rgb(var(--c-cream-deep) / <alpha-value>)',
          tint: 'rgb(var(--c-cream-tint) / <alpha-value>)',
        },
        custard: {
          DEFAULT: 'rgb(var(--c-custard) / <alpha-value>)',
          soft: 'rgb(var(--c-custard-soft) / <alpha-value>)',
          deep: 'rgb(var(--c-custard-deep) / <alpha-value>)',
        },
        apricot: {
          50: 'rgb(var(--c-apricot-50) / <alpha-value>)',
          100: 'rgb(var(--c-apricot-100) / <alpha-value>)',
          200: 'rgb(var(--c-apricot-200) / <alpha-value>)',
          300: 'rgb(var(--c-apricot-300) / <alpha-value>)',
          400: 'rgb(var(--c-apricot-400) / <alpha-value>)',
          DEFAULT: 'rgb(var(--c-apricot-500) / <alpha-value>)',
          500: 'rgb(var(--c-apricot-500) / <alpha-value>)',
          600: 'rgb(var(--c-apricot-600) / <alpha-value>)',
          700: 'rgb(var(--c-apricot-700) / <alpha-value>)',
          800: 'rgb(var(--c-apricot-800) / <alpha-value>)',
          900: 'rgb(var(--c-apricot-900) / <alpha-value>)',
          hover: 'rgb(var(--c-apricot-600) / <alpha-value>)',
          soft: 'rgb(var(--c-apricot-200) / <alpha-value>)',
          storm: 'rgb(var(--c-apricot-700) / <alpha-value>)',
        },
        brown: {
          50: 'rgb(var(--c-brown-50) / <alpha-value>)',
          100: 'rgb(var(--c-brown-100) / <alpha-value>)',
          200: 'rgb(var(--c-brown-200) / <alpha-value>)',
          300: 'rgb(var(--c-brown-300) / <alpha-value>)',
          400: 'rgb(var(--c-brown-400) / <alpha-value>)',
          DEFAULT: 'rgb(var(--c-brown-600) / <alpha-value>)',
          500: 'rgb(var(--c-brown-500) / <alpha-value>)',
          600: 'rgb(var(--c-brown-600) / <alpha-value>)',
          700: 'rgb(var(--c-brown-700) / <alpha-value>)',
          800: 'rgb(var(--c-brown-800) / <alpha-value>)',
          900: 'rgb(var(--c-brown-900) / <alpha-value>)',
          dark: 'rgb(var(--c-brown-800) / <alpha-value>)',
          soft: 'rgb(var(--c-brown-400) / <alpha-value>)',
          faint: 'rgb(var(--c-brown-100) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'rgb(var(--c-muted) / <alpha-value>)',
          deep: 'rgb(var(--c-muted-deep) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'rgb(var(--c-line) / <alpha-value>)',
          soft: 'rgb(var(--c-line-soft) / <alpha-value>)',
          strong: 'rgb(var(--c-line-strong) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)',
          secondary: 'rgb(var(--c-ink-secondary) / <alpha-value>)',
          muted: 'rgb(var(--c-ink-muted) / <alpha-value>)',
          faint: 'rgb(var(--c-ink-faint) / <alpha-value>)',
        },
        sage: {
          DEFAULT: 'rgb(var(--c-sage) / <alpha-value>)',
          soft: 'rgb(var(--c-sage-soft) / <alpha-value>)',
          deep: 'rgb(var(--c-sage-deep) / <alpha-value>)',
        },
        amber: {
          DEFAULT: 'rgb(var(--c-amber) / <alpha-value>)',
          soft: 'rgb(var(--c-amber-soft) / <alpha-value>)',
          deep: 'rgb(var(--c-amber-deep) / <alpha-value>)',
        },
        terracotta: {
          DEFAULT: 'rgb(var(--c-terracotta) / <alpha-value>)',
          soft: 'rgb(var(--c-terracotta-soft) / <alpha-value>)',
          dark: 'rgb(var(--c-terracotta-dark) / <alpha-value>)',
        },
      },
      fontFamily: {
        serif: ['"DM Serif Display"', 'Lora', 'Georgia', 'serif'],
        /* Rounded wordmark face, matching the original logo lettering. */
        brand: ['Fredoka', 'Nunito', 'system-ui', 'sans-serif'],
        sans: ['Inter', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        eyebrow: '0.16em',
        headline: '-0.022em',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      /* Layered, warm-tinted shadows: a tight contact shadow plus a wide ambient
         one, which reads as real depth rather than a grey blur. */
      boxShadow: {
        card: 'var(--shadow-card)',
        soft: 'var(--shadow-soft)',
        lift: 'var(--shadow-lift)',
        float: 'var(--shadow-float)',
        'apricot-glow': '0 4px 12px rgba(212,149,77,0.24), 0 12px 32px rgba(212,149,77,0.16)',
        'brown-glow': 'var(--shadow-brown-glow)',
        inset: 'var(--shadow-inset)',
        ring: 'var(--shadow-ring)',
      },
      /* One calm motion language: every plain `transition` eases out softly
         over 300ms instead of Tailwind's snappy 150ms default. */
      transitionDuration: {
        DEFAULT: '300ms',
        400: '400ms',
        600: '600ms',
        800: '800ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(.22,1,.36,1)',
        lumify: 'cubic-bezier(.22,1,.36,1)',
        'lumify-out': 'cubic-bezier(.16,1,.3,1)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(.98) translateY(4px)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        /* Exits: quicker than entrances, easing away rather than snapping. */
        'fade-out': { '0%': { opacity: '1' }, '100%': { opacity: '0' } },
        /* A happy little hop when a mood is chosen. */
        'bear-pop': {
          '0%': { transform: 'scale(1) rotate(0)' },
          '35%': { transform: 'scale(1.16) rotate(-6deg) translateY(-3px)' },
          '65%': { transform: 'scale(.97) rotate(3deg)' },
          '100%': { transform: 'scale(1.06) rotate(0)' },
        },
        /* Petals that drift out from the centre after a check-in (see Burst). */
        burst: {
          '0%': { opacity: '0', transform: 'translate(-50%, -50%) scale(.4)' },
          '10%': { opacity: '1' },
          '45%': {
            opacity: '1',
            transform: 'translate(calc(-50% + var(--dx) * .85), calc(-50% + var(--dy) * .85)) rotate(calc(var(--r) * .6)) scale(1)',
          },
          '100%': { opacity: '0', transform: 'translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 28px)) rotate(var(--r)) scale(.85)' },
        },
        'scale-out': {
          '0%': { opacity: '1', transform: 'scale(1)' },
          '100%': { opacity: '0', transform: 'scale(.98) translateY(4px)' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'slide-out-right': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'slide-out-left': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        breathe: {
          '0%,100%': { transform: 'scale(1)', opacity: '.55' },
          '50%': { transform: 'scale(1.06)', opacity: '.85' },
        },
        'orb-pulse': {
          '0%,100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.04)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-7px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'ring-out': {
          '0%': { transform: 'scale(.85)', opacity: '.5' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.22,1,.36,1) both',
        'fade-in': 'fade-in .6s cubic-bezier(.22,1,.36,1) both',
        'scale-in': 'scale-in .36s cubic-bezier(.22,1,.36,1) both',
        'slide-in-right': 'slide-in-right .45s cubic-bezier(.22,1,.36,1) both',
        'slide-in-left': 'slide-in-left .45s cubic-bezier(.22,1,.36,1) both',
        'slide-up': 'slide-up .45s cubic-bezier(.22,1,.36,1) both',
        'fade-out': 'fade-out .28s cubic-bezier(.4,0,.6,1) both',
        'bear-pop': 'bear-pop .55s cubic-bezier(.22,1,.36,1) both',
        burst: 'burst 1.5s ease-out both',
        'scale-out': 'scale-out .28s cubic-bezier(.4,0,.6,1) both',
        'slide-down': 'slide-down .28s cubic-bezier(.4,0,.6,1) both',
        'slide-out-right': 'slide-out-right .28s cubic-bezier(.4,0,.6,1) both',
        'slide-out-left': 'slide-out-left .28s cubic-bezier(.4,0,.6,1) both',
        breathe: 'breathe 6s ease-in-out infinite',
        'orb-pulse': 'orb-pulse 3.5s ease-in-out infinite',
        float: 'float 7s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        'ring-out': 'ring-out 2.8s cubic-bezier(.22,1,.36,1) infinite',
        marquee: 'marquee 38s linear infinite',
      },
    },
  },
  plugins: [],
}
