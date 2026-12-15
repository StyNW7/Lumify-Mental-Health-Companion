import Lenis from 'lenis'

/**
 * Inertia scrolling for the public site only. The dashboard keeps native
 * scrolling so nested panels, dialogs and charts behave exactly as before.
 *
 * Reduced motion (the OS setting or Lumify's own preference) turns it off.
 */
let lenis: Lenis | null = null
let frame = 0

export const NAV_OFFSET = 72

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return true
  return (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.motion === 'reduced'
  )
}

export function startSmoothScroll() {
  if (lenis || prefersReducedMotion()) return
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => 1 - Math.pow(1 - t, 4),
    smoothWheel: true,
    // Touch devices already have native momentum; leave them alone.
    syncTouch: false,
  })
  const raf = (time: number) => {
    lenis?.raf(time)
    frame = requestAnimationFrame(raf)
  }
  frame = requestAnimationFrame(raf)
}

export function stopSmoothScroll() {
  cancelAnimationFrame(frame)
  lenis?.destroy()
  lenis = null
}

/** Scroll to an absolute page offset, smoothly when allowed. */
export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.2 })
  else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
}

/** Scroll to an element (or the top), smoothly when allowed. */
export function scrollToTarget(target: HTMLElement | 'top', immediate = false) {
  if (lenis) {
    lenis.scrollTo(target === 'top' ? 0 : target, {
      offset: target === 'top' ? 0 : -NAV_OFFSET + 1,
      immediate,
      duration: 1.2,
    })
    return
  }
  const behavior: ScrollBehavior = immediate || prefersReducedMotion() ? 'instant' : 'smooth'
  if (target === 'top') window.scrollTo({ top: 0, behavior })
  else {
    const top = target.getBoundingClientRect().top + window.scrollY - NAV_OFFSET + 1
    window.scrollTo({ top, behavior })
  }
}
