import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Card } from '../ui/Card'
import { cn } from '../../lib/cn'

/**
 * A card that flips over when tapped. Both faces share one grid cell, so the
 * card is always as tall as its longer face and never jumps in size.
 */
export function FlipCard({
  front,
  back,
  label,
  flipHint,
  backHint,
}: {
  front: ReactNode
  back: ReactNode
  label: string
  flipHint: string
  backHint: string
}) {
  const [flipped, setFlipped] = useState(false)
  const toggle = () => setFlipped((f) => !f)
  const face = 'flex h-full flex-col [grid-area:1/1] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]'
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={label}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          toggle()
        }
      }}
      className="group cursor-pointer rounded-3xl outline-none [perspective:1200px] focus-visible:ring-2 focus-visible:ring-apricot-200 focus-visible:ring-offset-2"
    >
      <div
        className={cn(
          'grid h-full transition-transform duration-500 ease-in-out [transform-style:preserve-3d] motion-reduce:transition-none',
          flipped && '[transform:rotateY(180deg)]',
        )}
      >
        <Card padding="lg" interactive className={face} aria-hidden={flipped}>
          <div className="flex-1">{front}</div>
          <span className="mt-6 inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-gradient-to-b from-apricot-400 to-apricot px-4 text-xs font-semibold text-white shadow-apricot-glow transition-[filter] group-hover:brightness-[1.06]">
            {flipHint}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Card>
        <Card padding="lg" tone="cream" className={cn(face, '[transform:rotateY(180deg)]')} aria-hidden={!flipped}>
          <div className="flex-1">{back}</div>
          <p className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-apricot-600">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backHint}
          </p>
        </Card>
      </div>
    </div>
  )
}
