import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'lumify.theme'
const THEME_COLOR: Record<Theme, string> = { light: '#FAF9F4', dark: '#14100D' }
/** Theme switch timing: unhurried, starting gently and settling softly. */
const THEME_MS = 1100
const THEME_EASE = 'cubic-bezier(0.45, 0.05, 0.2, 1)'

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
      // theme spreads from the toggle (or the top-right corner) with a soft,
      // feathered edge, like light filling the room rather than a wipe.
      const x = origin?.x ?? window.innerWidth - 40
      const y = origin?.y ?? 40
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      const feather = Math.max(180, radius * 0.3)
      root.style.setProperty('--theme-x', `${x}px`)
      root.style.setProperty('--theme-y', `${y}px`)
      root.style.setProperty('--theme-feather', `${feather}px`)
      // Without registered custom properties the mask cannot animate; use a clip instead.
      const soft = typeof CSS !== 'undefined' && 'registerProperty' in CSS
      root.classList.add('theme-switching', soft ? 'theme-switching-soft' : 'theme-switching-clip')
      const transition = document.startViewTransition(apply)
      let reveal: Animation | undefined
      transition.ready
        .then(() => {
          const timing: KeyframeAnimationOptions = {
            duration: THEME_MS,
            easing: THEME_EASE,
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          }
          if (soft) {
            reveal = root.animate({ '--theme-reveal': ['0px', `${radius + feather}px`] }, timing)
          } else {
            reveal = root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, timing)
          }
        })
        .catch(() => undefined)
      transition.finished.finally(() => {
        reveal?.cancel()
        root.classList.remove('theme-switching', 'theme-switching-soft', 'theme-switching-clip')
        for (const name of ['--theme-x', '--theme-y', '--theme-feather']) root.style.removeProperty(name)
      })
      return
    }
    // Fallback: cross-fade colours so the switch is calm, not abrupt.
    root.classList.add('theme-transition')
    apply()
    window.setTimeout(() => root.classList.remove('theme-transition'), THEME_MS)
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
