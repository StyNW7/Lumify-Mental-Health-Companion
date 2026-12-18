import { useId } from 'react'
import { cn } from '../../lib/cn'

/** How many finished activities fill one jar. */
export const SPOONS_PER_JAR = 5

/** Splits a running total of finished activities into full jars and the jar being filled. */
export function honeyFrom(total: number) {
  const full = Math.floor(total / SPOONS_PER_JAR)
  const spoons = total % SPOONS_PER_JAR
  return { full, spoons, level: spoons / SPOONS_PER_JAR }
}

/**
 * A glass jar of honey. `level` runs from 0 (empty) to 1 (full); the honey
 * rises smoothly when it changes. Decorative: give the reader the numbers in text.
 */
export function HoneyJar({ level, className }: { level: number; className?: string }) {
  const id = useId()
  const clamped = Math.max(0, Math.min(1, level))
  // The jar's inside runs from y=34 (just under the neck) to y=132 (the base).
  // An empty jar keeps the honey (and its wavy top) fully below the base.
  const top = clamped > 0 ? 132 - clamped * 98 : 142
  return (
    <svg viewBox="0 0 120 140" aria-hidden="true" focusable="false" className={cn('block', className)}>
      <defs>
        <clipPath id={`${id}-body`}>
          <path d="M22 40Q22 32 30 32H90Q98 32 98 40V118Q98 132 84 132H36Q22 132 22 118Z" />
        </clipPath>
        <linearGradient id={`${id}-honey`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2C14E" />
          <stop offset="1" stopColor="#D9892B" />
        </linearGradient>
      </defs>

      {/* Glass */}
      <path d="M22 40Q22 32 30 32H90Q98 32 98 40V118Q98 132 84 132H36Q22 132 22 118Z" className="fill-surface" />

      {/* Honey, clipped to the glass, with a soft wave on top */}
      <g clipPath={`url(#${id}-body)`}>
        <g style={{ transform: `translateY(${top - 6}px)`, transition: 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
          <path d="M0 6Q15 0 30 6T60 6T90 6T120 6V140H0Z" fill={`url(#${id}-honey)`} />
          <path d="M0 6Q15 0 30 6T60 6T90 6T120 6" fill="none" stroke="#FBE3A0" strokeWidth="2" opacity={clamped > 0 ? 0.9 : 0} />
        </g>
      </g>

      {/* Glass outline and shine */}
      <path d="M22 40Q22 32 30 32H90Q98 32 98 40V118Q98 132 84 132H36Q22 132 22 118Z" fill="none" className="stroke-brown/35" strokeWidth="2.5" />
      <path d="M32 46V104" className="stroke-white" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      <path d="M32 112V118" className="stroke-white" strokeWidth="4" strokeLinecap="round" opacity="0.7" />

      {/* Neck and lid */}
      <rect x="32" y="22" width="56" height="12" rx="3" className="fill-surface stroke-brown/35" strokeWidth="2.5" />
      <rect x="26" y="8" width="68" height="16" rx="6" className="fill-apricot-700" />
      <path d="M30 16H90" className="stroke-apricot-300" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" />

      {/* A drip over the lid once the jar is full */}
      {clamped >= 1 ? (
        <path d="M74 22V30Q74 36 78 36Q82 36 82 30V22Z" fill={`url(#${id}-honey)`} />
      ) : null}

      {/* Label */}
      <rect x="40" y="70" width="40" height="26" rx="6" className="fill-cream" opacity="0.92" />
      <path
        d="M60 90C54 85 50 82 50 78.5C50 76 52 74 54.5 74C56.8 74 58.4 75.4 60 77.3C61.6 75.4 63.2 74 65.5 74C68 74 70 76 70 78.5C70 82 66 85 60 90Z"
        className="fill-terracotta/70"
      />
    </svg>
  )
}
