import { LumifyBear } from './LumifyBear'
import { cn } from '../../lib/cn'

const PINK = '#EFA59A'
const YELLOW = '#F3C969'
const CREAM = '#FFF4E2'
const LEAF = '#8FAE7E'
const LEAF_DARK = '#6E8E5F'

/** A five-petal flower on a stem, rooted at (x, ground). */
function Flower({ x, top, ground, color, r = 7, delay = 0 }: { x: number; top: number; ground: number; color: string; r?: number; delay?: number }) {
  const petals = [0, 72, 144, 216, 288].map((deg) => {
    const rad = ((deg - 90) * Math.PI) / 180
    return { cx: x + Math.cos(rad) * r * 0.85, cy: top + Math.sin(rad) * r * 0.85 }
  })
  return (
    <g className="flower-sway" style={{ animationDelay: `${delay}s` }}>
      <path d={`M${x} ${ground} C${x - 2} ${(ground + top) / 2} ${x + 2} ${(ground + top) / 2} ${x} ${top}`} stroke={LEAF_DARK} strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx={x + 5} cy={(ground + top) / 2 + 4} rx="5" ry="2.4" fill={LEAF} transform={`rotate(-30 ${x + 5} ${(ground + top) / 2 + 4})`} />
      {petals.map((p, i) => (
        <circle key={i} cx={p.cx} cy={p.cy} r={r * 0.62} fill={color} stroke="#C97F6E" strokeOpacity="0.35" strokeWidth="0.8" />
      ))}
      <circle cx={x} cy={top} r={r * 0.42} fill={color === YELLOW ? '#E59A45' : YELLOW} />
    </g>
  )
}

/** The Lumify bear cheering in a little flower patch. Decorative. */
export function FlowerBear({ className }: { className?: string }) {
  return (
    <div className={cn('relative h-40 w-56', className)} aria-hidden="true">
      {/* tall flowers behind the bear */}
      <svg viewBox="0 0 224 160" className="absolute inset-0 h-full w-full overflow-visible">
        <Flower x={34} top={70} ground={150} color={PINK} r={9} />
        <Flower x={58} top={92} ground={150} color={YELLOW} r={7} delay={0.6} />
        <Flower x={168} top={88} ground={150} color={CREAM} r={8} delay={0.3} />
        <Flower x={192} top={66} ground={150} color={PINK} r={9} delay={0.9} />
      </svg>
      <LumifyBear pose="excited" className="absolute bottom-3 left-1/2 w-28 -translate-x-1/2" />
      {/* grass mound and small flowers in front of the bear's feet */}
      <svg viewBox="0 0 224 160" className="absolute inset-0 h-full w-full overflow-visible">
        <path d="M8 160 C30 140 70 136 112 138 C154 136 194 140 216 160 Z" fill="#DDE7CF" />
        <path d="M20 160 C44 148 80 146 112 147 C144 146 180 148 204 160 Z" fill="#CBDBB8" />
        <Flower x={80} top={136} ground={156} color={CREAM} r={6} delay={0.4} />
        <Flower x={100} top={142} ground={158} color={PINK} r={5} delay={1.1} />
        <Flower x={126} top={140} ground={158} color={YELLOW} r={6} delay={0.2} />
        <Flower x={146} top={136} ground={156} color={PINK} r={6} delay={0.8} />
      </svg>
    </div>
  )
}
