import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Heart } from 'lucide-react'
import { prefersReducedMotion } from '../../lib/smoothScroll'

/**
 * A soft burst of petals and hearts from the centre of its (relative) parent.
 * Bump `trigger` to play it once; it removes itself when finished.
 */
export function Burst({ trigger, colors, count = 16 }: { trigger: number; colors: string[]; count?: number }) {
  const [playing, setPlaying] = useState(0)

  useEffect(() => {
    if (!trigger || prefersReducedMotion() || document.documentElement.dataset.motion === 'reduced') return
    setPlaying(trigger)
    const id = window.setTimeout(() => setPlaying(0), 1750)
    return () => window.clearTimeout(id)
  }, [trigger])

  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5
        const distance = 70 + Math.random() * 90
        return {
          heart: i % 3 === 0,
          size: 6 + Math.random() * 7,
          color: colors[i % colors.length],
          delay: Math.random() * 120,
          style: {
            '--dx': `${Math.cos(angle) * distance}px`,
            '--dy': `${Math.sin(angle) * distance - 30}px`,
            '--r': `${(Math.random() - 0.5) * 220}deg`,
          } as CSSProperties,
        }
      }),
    // A new arrangement for every play.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playing, count],
  )

  if (!playing) return null
  return (
    <span className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute left-1/2 top-1/2 animate-burst"
          style={{ ...p.style, animationDelay: `${p.delay}ms` }}
        >
          {p.heart ? (
            <Heart style={{ width: p.size + 6, height: p.size + 6, color: p.color }} fill="currentColor" strokeWidth={0} />
          ) : (
            <span className="block rounded-full" style={{ width: p.size, height: p.size, background: p.color }} />
          )}
        </span>
      ))}
    </span>
  )
}
