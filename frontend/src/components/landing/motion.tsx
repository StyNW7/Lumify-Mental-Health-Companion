import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { cn } from '../../lib/cn'
import { prefersReducedMotion } from '../../lib/smoothScroll'

/** Thin brand-gradient bar showing how far the page has been read. */
export function ScrollProgressBar() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  return (
    <div
      ref={bar}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-custard via-apricot to-brown-400"
    />
  )
}

/**
 * 0 → 1 progress of the viewport through a tall element. Used by the sticky
 * Detect · Support · Grow story. Returns 0 when motion is reduced.
 */
export function useSectionProgress(ref: RefObject<HTMLElement | null>) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const node = ref.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      const travel = rect.height - window.innerHeight
      const value = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0
      setProgress(value)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref])
  return progress
}

/** Which of the given section ids is currently under the navbar. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join('|')
  useEffect(() => {
    const sections = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => !!node)
    if (!sections.length || typeof IntersectionObserver === 'undefined') return
    const visible = new Map<string, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio)
          else visible.delete(entry.target.id)
        }
        const first = sections.find((s) => visible.has(s.id))
        setActive(first ? first.id : null)
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.01] },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [key])
  return active
}

/** Counts up to a number once it scrolls into view. */
export function CountUp({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className,
  duration = 1600,
}: {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  className?: string
  duration?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setShown(value)
      return
    }
    let frame = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - t, 3)
          setShown(value * eased)
          if (t < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.4 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value, duration])
  const numberLocale = document.documentElement.lang === 'id' ? 'id-ID' : 'en-US'
  const formatted = shown.toLocaleString(numberLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return (
    <span ref={ref} className={cn('tabular', className)}>
      {/* Screen readers get the final value straight away. */}
      <span aria-hidden="true">
        {prefix}
        {formatted}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {value.toLocaleString(numberLocale, { minimumFractionDigits: decimals })}
        {suffix}
      </span>
    </span>
  )
}

/**
 * Pointer-following spotlight. Writes CSS variables on the element so the
 * gradient follows the cursor without re-rendering React.
 */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const node = ref.current
    if (!node || prefersReducedMotion()) return
    let frame = 0
    let x = 0
    let y = 0
    const apply = () => {
      frame = 0
      const rect = node.getBoundingClientRect()
      node.style.setProperty('--spot-x', `${x - rect.left}px`)
      node.style.setProperty('--spot-y', `${y - rect.top}px`)
      node.style.setProperty('--tilt-x', `${((x - rect.left) / rect.width - 0.5).toFixed(3)}`)
      node.style.setProperty('--tilt-y', `${((y - rect.top) / rect.height - 0.5).toFixed(3)}`)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(apply)
    }
    node.addEventListener('pointermove', onMove)
    return () => {
      cancelAnimationFrame(frame)
      node.removeEventListener('pointermove', onMove)
    }
  }, [])
  return ref
}
