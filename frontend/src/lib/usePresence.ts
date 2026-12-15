import { useEffect, useState } from 'react'
import { prefersReducedMotion } from './smoothScroll'

/** How long exit animations run (matches the `*-out` animations in tailwind.config.js). */
export const EXIT_MS = 280

/**
 * Keeps an overlay mounted while it animates out. `mounted` says whether to
 * render it; `closing` is true during the exit animation, so the overlay can
 * switch to its `animate-*-out` classes instead of vanishing in one frame.
 */
export function usePresence(open: boolean, duration = EXIT_MS) {
  const [mounted, setMounted] = useState(open)
  // Opening mounts immediately, during render, so the entrance starts at once.
  if (open && !mounted) setMounted(true)
  const closing = mounted && !open

  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : duration)
    return () => window.clearTimeout(timer)
  }, [closing, duration])

  return { mounted: mounted || open, closing }
}
