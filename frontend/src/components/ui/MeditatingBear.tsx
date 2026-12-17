import { useId } from 'react'
import { cn } from '../../lib/cn'
import { prefersReducedMotion } from '../../lib/smoothScroll'

const SHEET = '/images/mascot/pose-sheet.png'
const LINE = '#3A2216'

/** Turns the sheet's white paper transparent; a lower cut-off also drops light fringes. */
const paper = (cutoff: number) => `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1 -1 0 ${cutoff}`

/** Where each foot sits on the "reading" pose, and how far it moves to sit under this bear. */
const feet = [
  { cx: 263, cy: 904.5, rx: 18.5, ry: 24.5, dx: 335, dy: -619 },
  { cx: 337.5, cy: 913, rx: 18.5, ry: 24, dx: 327, dy: -624 },
]

/** The "happy" head (eyes closed, smiling), scaled onto the "front" pose head. */
const HEAD = { x: 379, y: 1042, w: 131, h: 115 }
const HEAD_SCALE = 97 / 130
const HEAD_DX = 581 - 379 * HEAD_SCALE
const HEAD_DY = 76 - 1042 * HEAD_SCALE

/** The middle of the hips, where breathing grows from. */
const HIP_X = 631
const HIP_Y = 288

/**
 * Lumify sitting calmly, put together only from the pose sheet so it matches every
 * other bear: the body of the "front" pose cut at the hips, the two upturned feet of
 * the "reading" pose, and the "happy" head with its eyes closed. The body breathes.
 */
export function MeditatingBear({ className }: { className?: string }) {
  const id = useId()
  const still = prefersReducedMotion()
  return (
    <svg
      viewBox="540 72 182 250"
      width="182"
      height="250"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none block overflow-visible mix-blend-multiply dark:mix-blend-normal', className)}
    >
      <defs>
        <filter id={`${id}-paper`} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix type="matrix" values={paper(2.82)} />
        </filter>
        <filter id={`${id}-paper-head`} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix type="matrix" values={paper(2.35)} />
        </filter>
        <clipPath id={`${id}-torso`}>
          {/* arms reach out to x 546 up top; below them the cut tucks in past a stray mark on the sheet */}
          <path d="M545 72H720V288H560V252H545Z" />
        </clipPath>
        {feet.map((foot, k) => (
          <clipPath key={k} id={`${id}-foot-${k}`}>
            <ellipse cx={foot.cx} cy={foot.cy} rx={foot.rx} ry={foot.ry} />
          </clipPath>
        ))}
        <clipPath id={`${id}-head`}>
          <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} />
        </clipPath>
      </defs>

      {/* Body and head breathe together, scaling from the hips so they stay on the feet. */}
      <g transform={`translate(${HIP_X} ${HIP_Y})`}>
        <g>
          {!still && (
            <animateTransform
              attributeName="transform"
              type="scale"
              values="1 1;1.02 1.035;1 1"
              keyTimes="0;0.5;1"
              calcMode="spline"
              keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
              dur="8s"
              repeatCount="indefinite"
            />
          )}
          <g transform={`translate(${-HIP_X} ${-HIP_Y})`}>
            <image href={SHEET} width="1254" height="1254" filter={`url(#${id}-paper)`} clipPath={`url(#${id}-torso)`} />
            <g transform={`translate(${HEAD_DX} ${HEAD_DY}) scale(${HEAD_SCALE})`}>
              <g clipPath={`url(#${id}-head)`}>
                <image href={SHEET} width="1254" height="1254" filter={`url(#${id}-paper-head)`} />
              </g>
            </g>
          </g>
        </g>
      </g>

      {feet.map((foot, k) => (
        <g key={k} transform={`translate(${foot.dx} ${foot.dy})`}>
          <g clipPath={`url(#${id}-foot-${k})`}>
            <image href={SHEET} width="1254" height="1254" filter={`url(#${id}-paper)`} />
          </g>
          <ellipse cx={foot.cx} cy={foot.cy} rx={foot.rx} ry={foot.ry} fill="none" stroke={LINE} strokeWidth="1.7" />
        </g>
      ))}
    </svg>
  )
}
