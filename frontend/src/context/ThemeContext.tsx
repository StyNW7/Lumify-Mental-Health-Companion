import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'lumify.theme'
const THEME_COLOR: Record<Theme, string> = { light: '#FAF9F4', dark: '#14100D' }

/** index.html applies the saved theme before React starts, so there is no flash. */
function initialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') return 'dark'
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

/** Viewport point the new theme spreads from (usually the toggle's centre). */
export interface ThemeOrigin {
  x: number
  y: number
}

interface ThemeContextValue {
  theme: Theme
  isDark: boolean
  setTheme: (theme: Theme, origin?: ThemeOrigin) => void
  toggleTheme: (origin?: ThemeOrigin) => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(initialTheme)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
  }, [theme])

  const setTheme = useCallback((next: Theme, origin?: ThemeOrigin) => {
    const root = document.documentElement
    if (root.dataset.theme === next) return
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* storage unavailable */
    }
    const apply = () => {
      root.dataset.theme = next
      flushSync(() => setThemeState(next))
    }
    const reduced = root.dataset.motion === 'reduced' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      apply()
      return
    }
    if (typeof document.startViewTransition === 'function') {
      // The browser snapshots the old and new page and blends them on the GPU,
      // so gradients, shadows, images and colours all change together. The new
      // theme grows as a circle from the toggle (or the top-right corner).
      const x = origin?.x ?? window.innerWidth - 40
      const y = origin?.y ?? 40
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      root.classList.add('theme-switching')
      const transition = document.startViewTransition(apply)
      transition.ready
        .then(() => {
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
          )
        })
        .catch(() => undefined)
      transition.finished.finally(() => root.classList.remove('theme-switching'))
      return
    }
    // Fallback: cross-fade colours for a moment so the switch is calm, not abrupt.
    root.classList.add('theme-transition')
    apply()
    window.setTimeout(() => root.classList.remove('theme-transition'), 500)
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme: (origin?: ThemeOrigin) => setTheme(theme === 'dark' ? 'light' : 'dark', origin),
    }),
    [theme, setTheme],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
