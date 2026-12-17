import { useId } from 'react'
import { cn } from '../../lib/cn'

const SHEET = '/images/mascot/pose-sheet.png'
const PAPER = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1 -1 0 2.82'

/** The two paws of the "love" pose, which hug the heart from either side. */
const paws = [
  { cx: 714, cy: 545, rx: 19, ry: 22 },
  { cx: 778, cy: 545, rx: 19, ry: 22 },
]

/**
 * The Lumify bear holding a phone. Built from the "love" pose: a phone is laid over
 * the heart it is hugging, and the pose's own paws are drawn again on top, so the
 * bear really grips the phone and the art stays the sheet's own.
 */
export function PhoneBear({ className }: { className?: string }) {
  const id = useId()
  const image = (clip?: string) => (
    <image href={SHEET} width="1254" height="1254" filter={`url(#${id}-paper)`} clipPath={clip} />
  )
  return (
    <svg
      viewBox="666 413 165 242"
      width="165"
      height="242"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none block h-auto overflow-hidden mix-blend-multiply dark:mix-blend-normal', className)}
    >
      <defs>
        <filter id={`${id}-paper`} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix type="matrix" values={PAPER} />
        </filter>
        {paws.map((paw, k) => (
          <clipPath key={k} id={`${id}-paw-${k}`}>
            <ellipse cx={paw.cx} cy={paw.cy} rx={paw.rx} ry={paw.ry} />
          </clipPath>
        ))}
      </defs>

      {image()}

      {/* the phone, covering the heart */}
      <g transform="rotate(-4 746 533)">
        <rect x="713" y="491" width="66" height="84" rx="9" fill="#3E302A" stroke="#2A1D16" strokeWidth="1.5" />
        <rect x="718" y="499" width="56" height="69" rx="5" fill="#FCE9CF" />
        <rect x="738" y="494" width="16" height="2.6" rx="1.3" fill="#6B5A50" />
        <path d="M746 528c-8-5.5-11-9.5-11-13.5a5.5 5.5 0 0 1 11-1.5a5.5 5.5 0 0 1 11 1.5c0 4-3 8-11 13.5z" fill="#E9776A" />
      </g>

      {/* the pose's own paws, back on top so they grip the phone */}
      {paws.map((_, k) => (
        <g key={k}>{image(`url(#${id}-paw-${k})`)}</g>
      ))}
    </svg>
  )
}
