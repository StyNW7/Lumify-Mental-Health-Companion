import { useEffect, useId, useState } from 'react'
import { cn } from '../../lib/cn'

/*
 * The Lumify bear peeking over an edge and waving, cut from the "wave" pose on
 * the pose sheet. The raised forearm is clipped into its own layer and rocks
 * around the shoulder, so only the arm waves while the head stays still.
 * All numbers below are pose-sheet pixel coordinates.
 */
// Head and raised paw of the wave pose, cut off just below the sign's top edge so the
// body never shows beside a narrow sign. Extra room on the left for the paw's swing.
const VIEW = '466 402 199 98'
// The raised arm, cut along the gap between arm and head. Below the wrist it
// joins the shoulder; that seam sits behind the sign the bear peeks over.
const ARM_SHAPE = 'L544 417L540 444L532 460L530 478L534 502L478 502Z'
const ARM = `M478 417${ARM_SHAPE}`
const BODY = `M478 402H665V654H478Z M478 417${ARM_SHAPE}` // everything except the arm (even-odd)
// Fur-coloured patch behind the shoulder so a gap never shows background.
const SHOULDER = 'M498 484C512 480 532 480 540 486L542 506H494Z'
const PIVOT = '516 500'

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

export function PeekingBear({ className }: { className?: string }) {
  const id = useId()
  const reduced = useReducedMotion()
  const image = (clip: string) => (
    <image href="/images/mascot/pose-sheet.png" width="1254" height="1254" filter={`url(#${id}-paper)`} clipPath={`url(#${clip})`} />
  )
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={VIEW}
      className={cn('pointer-events-none block h-auto overflow-hidden mix-blend-multiply dark:mix-blend-normal', className)}
    >
      <defs>
        {/* Same paper filter as LumifyBear: the sheet's white turns transparent. */}
        <filter id={`${id}-paper`} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1 -1 0 2.82" />
        </filter>
        <clipPath id={`${id}-body`}>
          <path d={BODY} clipRule="evenodd" />
        </clipPath>
        <clipPath id={`${id}-arm`}>
          <path d={ARM} />
        </clipPath>
      </defs>
      <path d={SHOULDER} fill="#81492E" />
      {image(`${id}-body`)}
      <g>
        {image(`${id}-arm`)}
        {reduced ? null : (
          <animateTransform
            attributeName="transform"
            type="rotate"
            dur="2.8s"
            repeatCount="indefinite"
            keyTimes="0;0.1;0.2;0.3;0.4;0.5;1"
            values={`0 ${PIVOT};-11 ${PIVOT};5 ${PIVOT};-11 ${PIVOT};5 ${PIVOT};0 ${PIVOT};0 ${PIVOT}`}
            calcMode="spline"
            keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0 0 1 1"
          />
        )}
      </g>
    </svg>
  )
}

/** A paw resting on an edge: rounded back on top, toes curling down over the front. */
export function RestingPaw({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 44 36" className={cn('pointer-events-none block drop-shadow-sm', className)}>
      <path
        d="M6 21 C6 9 13 3 22 3 C31 3 38 9 38 21 L38 25 C38 30 35 32.5 31.5 31.5 C29.5 34.5 25 34.5 22 32 C19 34.5 14.5 34.5 12.5 31.5 C9 32.5 6 30 6 25 Z"
        fill="#734631"
        stroke="#3D2418"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* toe lines, running up from the bottom */}
      <path d="M13 31 C13.5 28 14 26.5 15 25.5 M22 32 L22 26 M31 31 C30.5 28 30 26.5 29 25.5" fill="none" stroke="#3D2418" strokeWidth="1.4" strokeLinecap="round" />
      {/* soft highlight on the back of the paw */}
      <path d="M12 12 C15 8 20 7 25 8" fill="none" stroke="#9A6247" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}
