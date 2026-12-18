import { cn } from '../../lib/cn'

/** One soft leaf, pointing right from its stem at (0, 0). */
function Leaf({ x, y, rotate, size = 1, tone }: { x: number; y: number; rotate: number; size?: number; tone: 'light' | 'deep' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${size})`}>
      <path
        d="M0 0C9-11 27-12 40 0C27 12 9 11 0 0Z"
        className={tone === 'deep' ? 'fill-sage' : 'fill-sage/45'}
      />
      <path d="M2 0H34" className="stroke-sage-deep/40" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </g>
  )
}

/** Two gentle sprigs of leaves to tuck behind a bear for a calm, peaceful feel. */
export function Leaves({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 180" aria-hidden="true" focusable="false" className={cn('pointer-events-none', className)}>
      {/* Left sprig */}
      <path d="M70 178C58 140 40 110 14 86" className="stroke-sage-deep/50" strokeWidth="2" strokeLinecap="round" fill="none" />
      <Leaf x={62} y={150} rotate={-150} tone="light" />
      <Leaf x={52} y={128} rotate={-40} size={0.9} tone="deep" />
      <Leaf x={40} y={112} rotate={-160} size={0.85} tone="deep" />
      <Leaf x={28} y={98} rotate={-60} size={0.75} tone="light" />
      <Leaf x={14} y={86} rotate={-120} size={0.7} tone="light" />
      {/* Right sprig */}
      <path d="M150 178C164 136 184 104 210 78" className="stroke-sage-deep/50" strokeWidth="2" strokeLinecap="round" fill="none" />
      <Leaf x={158} y={150} rotate={-30} tone="light" />
      <Leaf x={168} y={126} rotate={-140} size={0.9} tone="deep" />
      <Leaf x={182} y={106} rotate={-20} size={0.85} tone="deep" />
      <Leaf x={196} y={90} rotate={-120} size={0.75} tone="light" />
      <Leaf x={210} y={78} rotate={-60} size={0.7} tone="light" />
      {/* A couple of drifting leaves */}
      <Leaf x={34} y={40} rotate={-25} size={0.5} tone="deep" />
      <Leaf x={186} y={30} rotate={200} size={0.45} tone="light" />
    </svg>
  )
}

/** A five-petal flower on a thin stem, its head at (x, y). */
function Flower({ x, y, stem, petal, size = 1 }: { x: number; y: number; stem: number; petal: string; size?: number }) {
  return (
    <g>
      <path d={`M${x} ${y}V${y + stem}`} className="stroke-sage-deep/60" strokeWidth="1.6" strokeLinecap="round" />
      <g transform={`translate(${x} ${y}) scale(${size})`}>
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="0" cy="-6" rx="4" ry="6" transform={`rotate(${r})`} className={petal} />
        ))}
        <circle r="3.2" className="fill-custard" />
      </g>
    </g>
  )
}

/** A grass tuft standing on the ground at (x, y). */
function Grass({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x - 6} ${y}C${x - 6} ${y - 8} ${x - 9} ${y - 12} ${x - 12} ${y - 16}M${x} ${y}C${x} ${y - 10} ${x + 1} ${y - 16} ${x} ${y - 22}M${x + 6} ${y}C${x + 6} ${y - 8} ${x + 9} ${y - 12} ${x + 13} ${y - 15}`}
      className="stroke-sage"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
    />
  )
}

/**
 * A small garden scene (ground, grass, flowers, a butterfly) for a bear to
 * wander through. The bear is drawn on top by the caller, around the middle.
 */
export function Garden({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 170" aria-hidden="true" focusable="false" className={cn('pointer-events-none', className)}>
      {/* Ground */}
      <path d="M0 170C20 150 70 142 140 144C210 146 258 152 280 170Z" className="fill-sage/25" />
      {/* Back flowers */}
      <Flower x={28} y={108} stem={46} petal="fill-apricot-300" />
      <Flower x={58} y={92} stem={60} petal="fill-terracotta/50" size={1.15} />
      <Flower x={232} y={100} stem={50} petal="fill-apricot-300" size={1.1} />
      <Flower x={258} y={118} stem={38} petal="fill-terracotta/50" size={0.9} />
      {/* Leafy bush on the left */}
      <Leaf x={14} y={150} rotate={-110} size={0.9} tone="deep" />
      <Leaf x={20} y={150} rotate={-60} size={0.8} tone="light" />
      <Leaf x={86} y={152} rotate={-120} size={0.7} tone="light" />
      <Leaf x={90} y={152} rotate={-50} size={0.75} tone="deep" />
      {/* Grass */}
      <Grass x={44} y={160} />
      <Grass x={110} y={154} />
      <Grass x={196} y={156} />
      <Grass x={246} y={162} />
      {/* Leaves on the right */}
      <Leaf x={206} y={152} rotate={-130} size={0.8} tone="deep" />
      <Leaf x={212} y={152} rotate={-40} size={0.7} tone="light" />
      {/* Butterfly */}
      <g transform="translate(206 44) rotate(-12)">
        <ellipse cx="-6" cy="-3" rx="6" ry="5" className="fill-apricot-300" />
        <ellipse cx="6" cy="-3" rx="6" ry="5" className="fill-apricot-300" />
        <ellipse cx="-4.5" cy="4" rx="4" ry="3.5" className="fill-terracotta/50" />
        <ellipse cx="4.5" cy="4" rx="4" ry="3.5" className="fill-terracotta/50" />
        <path d="M0 -6V8" className="stroke-brown" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <path d="M150 58C162 46 176 64 188 50S198 44 200 46" className="stroke-brown/30" strokeWidth="1.2" strokeDasharray="2 4" strokeLinecap="round" fill="none" />
    </svg>
  )
}
