import { useSyncExternalStore } from 'react'

/** Matches Tailwind's breakpoints, so JS and CSS switch layouts at the same width. */
export const breakpoints = {
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
} as const

/** Live result of a CSS media query; re-renders when it starts or stops matching. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia?.(query)
      list?.addEventListener('change', onChange)
      return () => list?.removeEventListener('change', onChange)
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  )
}
