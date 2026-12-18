import type { MoodEntry } from '../../api/schema'
import { LumifyBear } from '../ui/LumifyBear'
import { Card } from '../ui/Card'
import { useLang } from '../../i18n'

type Label = MoodEntry['label']

/**
 * Every mood grows something lovely. Low moods are never wilted or bare:
 * the point is that naming a feeling, any feeling, plants a flower.
 */
const plants: Record<Label, { en: string; id: string }> = {
  very_good: { en: 'Sunflower', id: 'Bunga matahari' },
  good: { en: 'Tulip', id: 'Tulip' },
  neutral: { en: 'Daisy', id: 'Aster' },
  low: { en: 'Lavender', id: 'Lavender' },
  very_low: { en: 'Clover', id: 'Semanggi' },
  unknown: { en: 'Little sprout', id: 'Tunas kecil' },
}

const COLS = 10
const ROWS = 4
const MAX = COLS * ROWS

/** A small, stable number from an id, so each flower keeps its spot between visits. */
function jitter(id: string, spread: number) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * spread
}

/** Shared gradients for every plant. Render once inside each <svg> that draws plants. */
export function PlantDefs() {
  return (
    <defs>
      <linearGradient id="mg-leaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#B7CFA0" />
        <stop offset="1" stopColor="#7FA06A" />
      </linearGradient>
      <linearGradient id="mg-leaf-deep" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#9DBE86" />
        <stop offset="1" stopColor="#5F8450" />
      </linearGradient>
      <radialGradient id="mg-sun-petal" cx="0.5" cy="1" r="1">
        <stop offset="0" stopColor="#F7A93B" />
        <stop offset="0.6" stopColor="#F8CB4E" />
        <stop offset="1" stopColor="#FCE08A" />
      </radialGradient>
      <radialGradient id="mg-sun-core" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#9A6A42" />
        <stop offset="1" stopColor="#5E3A22" />
      </radialGradient>
      <linearGradient id="mg-tulip" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F9B79A" />
        <stop offset="1" stopColor="#E07A5F" />
      </linearGradient>
      <linearGradient id="mg-tulip-front" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FBC9B0" />
        <stop offset="1" stopColor="#EA8E70" />
      </linearGradient>
      <linearGradient id="mg-daisy" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#F6EEDF" />
      </linearGradient>
      <radialGradient id="mg-daisy-core" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#FCE08A" />
        <stop offset="1" stopColor="#EBA93A" />
      </radialGradient>
      <linearGradient id="mg-lavender" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D9CCF0" />
        <stop offset="1" stopColor="#9C85CC" />
      </linearGradient>
    </defs>
  )
}

/** A soft, gently curved stem from the ground (0, 0) up to (bend, -h). */
function Stem({ h, bend = 0 }: { h: number; bend?: number }) {
  return <path d={`M0 0Q${bend * 1.6} ${-h * 0.55} ${bend} ${-h}`} stroke="#6F9160" strokeWidth="2.2" strokeLinecap="round" fill="none" />
}

/** A pointed leaf leaving the stem at (0, y), tilted up to one side, with a pale midrib. */
function Leaf({ y, side, size = 1, deep }: { y: number; side: 1 | -1; size?: number; deep?: boolean }) {
  return (
    <g transform={`translate(0 ${y}) scale(${side * size} ${size}) rotate(-28)`}>
      <path d="M0 0C5 -6 14 -7 20 -2C14 4 5 4 0 0Z" fill={deep ? 'url(#mg-leaf-deep)' : 'url(#mg-leaf)'} />
      <path d="M1 0Q10 -2 18 -2" stroke="#E4EFD8" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.8" />
    </g>
  )
}

/** One plant, drawn with its base at (0, 0). `bend` leans the stem a little so a bed looks natural. */
export function Plant({ label, bend = 0 }: { label: Label; bend?: number }) {
  switch (label) {
    case 'very_good': {
      const h = 40
      return (
        <g>
          <Stem h={h} bend={bend} />
          <Leaf y={-12} side={1} size={1.1} deep />
          <Leaf y={-20} side={-1} size={1} />
          <g transform={`translate(${bend} ${-h})`}>
            {Array.from({ length: 14 }, (_, i) => (
              <path key={`b${i}`} d="M0 0C-3 -5 -2.4 -11 0 -13C2.4 -11 3 -5 0 0Z" fill="#F0A23A" transform={`rotate(${i * (360 / 14) + 12}) translate(0 -4)`} />
            ))}
            {Array.from({ length: 14 }, (_, i) => (
              <path key={`f${i}`} d="M0 0C-3 -5 -2.6 -10 0 -12C2.6 -10 3 -5 0 0Z" fill="url(#mg-sun-petal)" transform={`rotate(${i * (360 / 14)}) translate(0 -4)`} />
            ))}
            <circle r="6.2" fill="url(#mg-sun-core)" />
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <circle key={r} r="0.7" cx="0" cy="-3.4" fill="#C79A63" transform={`rotate(${r})`} />
            ))}
            <circle r="0.8" fill="#C79A63" />
          </g>
        </g>
      )
    }
    case 'good': {
      const h = 32
      return (
        <g>
          <Stem h={h} bend={bend} />
          <path d={`M0 -2C-7 -8 -9 -20 -5 -28C-3 -18 -1 -10 0 -2Z`} fill="url(#mg-leaf)" />
          <path d={`M0 -2C6 -9 8 -19 5 -25C3 -17 1 -10 0 -2Z`} fill="url(#mg-leaf-deep)" />
          <g transform={`translate(${bend} ${-h})`}>
            <path d="M-8 -2C-10 -9 -8 -16 -4 -18C-3 -12 -1 -7 0 -4C1 -7 3 -12 4 -18C8 -16 10 -9 8 -2C6 3 -6 3 -8 -2Z" fill="url(#mg-tulip)" />
            <path d="M-4.5 0C-6 -7 -3 -15 0 -17C3 -15 6 -7 4.5 0C2.5 3 -2.5 3 -4.5 0Z" fill="url(#mg-tulip-front)" />
            <path d="M-1.5 -4C-2 -9 -1 -13 0 -14" stroke="#FFE3D4" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.8" />
          </g>
        </g>
      )
    }
    case 'neutral': {
      const h = 30
      return (
        <g>
          <Stem h={h} bend={bend} />
          <Leaf y={-8} side={-1} size={0.9} />
          <Leaf y={-15} side={1} size={0.8} deep />
          <g transform={`translate(${bend} ${-h})`}>
            {Array.from({ length: 14 }, (_, i) => (
              <path
                key={i}
                d="M0 0C-2.4 -3 -2.2 -9 0 -10.5C2.2 -9 2.4 -3 0 0Z"
                fill="url(#mg-daisy)"
                stroke="#E9DFCC"
                strokeWidth="0.5"
                transform={`rotate(${i * (360 / 14)}) translate(0 -2.5)`}
              />
            ))}
            <circle r="4" fill="url(#mg-daisy-core)" />
            <circle r="1.4" cx="-1.2" cy="-1.2" fill="#FFF3C4" opacity="0.8" />
          </g>
        </g>
      )
    }
    case 'low': {
      const h = 22
      const buds = [0, 1, 2, 3, 4, 5, 6, 7]
      return (
        <g>
          <Stem h={h + 14} bend={bend} />
          <path d="M0 -1C-5 -6 -6 -16 -3 -22C-2 -14 -1 -7 0 -1Z" fill="url(#mg-leaf)" />
          <path d="M0 -1C4 -7 5 -15 3 -20C2 -13 1 -7 0 -1Z" fill="url(#mg-leaf-deep)" />
          <g transform={`translate(${bend} ${-h})`}>
            {buds.map((i) => {
              const y = -i * 3.4
              const r = 3.1 - i * 0.22
              return (
                <g key={i}>
                  <ellipse cx={-r * 0.8} cy={y} rx={r} ry={r * 1.25} fill="url(#mg-lavender)" transform={`rotate(-18 ${-r * 0.8} ${y})`} />
                  <ellipse cx={r * 0.8} cy={y - 1.5} rx={r} ry={r * 1.25} fill="url(#mg-lavender)" transform={`rotate(18 ${r * 0.8} ${y - 1.5})`} />
                </g>
              )
            })}
            <ellipse cx="0" cy="-28" rx="1.6" ry="2.4" fill="#E6DDF6" />
          </g>
        </g>
      )
    }
    case 'very_low':
      return (
        <g>
          <path d={`M0 0Q${bend} -10 ${bend * 0.6} -18`} stroke="#6F9160" strokeWidth="2" strokeLinecap="round" fill="none" />
          <g transform={`translate(${bend * 0.6} -20)`}>
            {[0, 120, 240].map((r) => (
              <g key={r} transform={`rotate(${r})`}>
                <path d="M0 0C-8 -3 -10 -12 -4.5 -14C-2 -14.6 -0.4 -13 0 -11C0.4 -13 2 -14.6 4.5 -14C10 -12 8 -3 0 0Z" fill="url(#mg-leaf)" />
                <path d="M0 -1.5C-2.4 -5 -3.2 -8 -3 -10M0 -1.5C2.4 -5 3.2 -8 3 -10" stroke="#EAF2DF" strokeWidth="0.9" strokeLinecap="round" fill="none" opacity="0.85" />
              </g>
            ))}
            <circle r="1.8" fill="#5F8450" />
          </g>
          {/* A tiny white clover blossom beside it */}
          <path d="M0 0Q5 -6 8 -12" stroke="#6F9160" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <g transform="translate(8 -14)">
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse key={i} cx="0" cy="-2.6" rx="1.2" ry="2.6" fill="#FFFFFF" stroke="#E7D9E9" strokeWidth="0.4" transform={`rotate(${i * 40})`} />
            ))}
            <circle r="1.4" fill="#F4E4F0" />
          </g>
        </g>
      )
    default:
      return (
        <g>
          <path d="M0 0Q0.6 -6 0 -11" stroke="#6F9160" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M0 -10C-4 -9 -10 -12 -11 -18C-6 -19 -1 -16 0 -10Z" fill="url(#mg-leaf)" />
          <path d="M0 -10C4 -10 10 -14 11 -20C5 -21 0 -17 0 -10Z" fill="url(#mg-leaf-deep)" />
          <path d="M-1 -11Q-6 -14 -9 -17M1 -11Q6 -15 9 -19" stroke="#EAF2DF" strokeWidth="0.7" strokeLinecap="round" fill="none" opacity="0.8" />
        </g>
      )
  }
}

/** Little tufts of grass along the ground, placed the same on every visit. */
function Tufts() {
  const spots = [24, 70, 118, 172, 214, 262, 310, 352, 404, 450, 498, 548, 596]
  return (
    <g>
      {spots.map((x, i) => {
        const y = 168 + (i % 3) * 9
        return (
          <path
            key={x}
            d={`M${x - 5} ${y}Q${x - 6} ${y - 6} ${x - 9} ${y - 10}M${x} ${y}Q${x + 0.5} ${y - 8} ${x - 1} ${y - 13}M${x + 5} ${y}Q${x + 6} ${y - 6} ${x + 9} ${y - 9}`}
            stroke="#8FAE79"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
        )
      })}
      {[90, 236, 380, 520].map((x) => (
        <ellipse key={x} cx={x} cy={186} rx="4" ry="2.2" fill="#C9BBA3" opacity="0.7" />
      ))}
    </g>
  )
}

/** A garden that grows one plant per mood check-in. The newest are in front. */
export function MoodGarden({ entries }: { entries: MoodEntry[] }) {
  const { t } = useLang()
  const checkIns = entries
    .filter((m) => m.source === 'check_in')
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  const shown = checkIns.slice(-MAX)
  const total = checkIns.length
  const newestId = shown[shown.length - 1]?.id
  const kinds = (Object.keys(plants) as Label[]).filter((l) => checkIns.some((m) => m.label === l))

  // Fill the back row first so the most recent flowers stand in front.
  const firstRow = ROWS - Math.ceil(shown.length / COLS)
  const placed = shown.map((m, i) => {
    const row = firstRow + Math.floor(i / COLS)
    const col = i % COLS
    const depth = row / (ROWS - 1)
    return {
      m,
      x: 40 + col * 56 + (row % 2 ? 22 : 0) + jitter(m.id, 18),
      y: 92 + row * 26 + jitter(m.id + 'y', 6),
      scale: 0.95 + depth * 0.45,
    }
  })

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 p-6 pb-2 sm:p-7 sm:pb-2">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Your mood garden', 'Taman mood-mu')}</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-secondary">
            {total
              ? t('Every check-in plants a flower. Every feeling grows something, even the heavy ones.', 'Setiap check-in menanam satu bunga. Setiap perasaan menumbuhkan sesuatu, bahkan yang berat sekalipun.')
              : t('Your first check-in plants your first flower. Every feeling grows something.', 'Check-in pertamamu menanam bunga pertamamu. Setiap perasaan menumbuhkan sesuatu.')}
          </p>
        </div>
        <p className="rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage-deep">
          {t(total === 1 ? '1 flower planted' : `${total} flowers planted`, `${total} bunga tertanam`)}
        </p>
      </div>

      <div className="relative">
        <svg
          viewBox="0 30 640 170"
          className="block w-full"
          role="img"
          aria-label={t(`A garden with ${total} flowers, one for each check-in.`, `Taman dengan ${total} bunga, satu untuk setiap check-in.`)}
        >
          <PlantDefs />
          <defs>
            <linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFBF2" stopOpacity="0" />
              <stop offset="1" stopColor="#EEF3E6" />
            </linearGradient>
          </defs>
          <rect width="640" height="200" fill="url(#garden-sky)" />
          <path d="M0 96C120 80 260 86 360 82C470 78 560 84 640 92V200H0Z" fill="#DDE8CF" />
          <path d="M0 140C140 128 300 136 420 130C520 126 590 132 640 138V200H0Z" fill="#CFDDBE" />
          <Tufts />
          {placed.map(({ m, x, y, scale }) => (
            <g key={m.id} transform={`translate(${x} ${y}) scale(${scale})`}>
              <g className={m.id === newestId ? 'animate-scale-in' : undefined} style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}>
                <ellipse cx="0" cy="1" rx="7" ry="2" fill="#6F8F5E" opacity="0.18" />
                <Plant label={m.label} bend={jitter(m.id + 'b', 7)} />
              </g>
            </g>
          ))}
          {total === 0 ? (
            <g transform="translate(300 150)">
              <ellipse cx="0" cy="2" rx="26" ry="5" fill="#B9A27E" opacity="0.5" />
              <text y="-12" textAnchor="middle" fontSize="12" fill="#8A7660">
                {t('plant your first flower', 'tanam bunga pertamamu')}
              </text>
            </g>
          ) : null}
        </svg>
        <LumifyBear pose="walking" scale={0.42} className="absolute bottom-2 right-4 hidden sm:block" />
      </div>

      {kinds.length ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 border-t border-line px-6 py-4 sm:px-7" aria-label={t('What grows from each mood', 'Apa yang tumbuh dari tiap mood')}>
          {kinds.map((l) => (
            <li key={l} className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <svg viewBox="-16 -56 32 60" className="h-7 w-5" aria-hidden="true">
                <PlantDefs />
                <Plant label={l} />
              </svg>
              <span>
                <span className="font-semibold text-brown-dark">{t(plants[l])}</span> · {wordsFor(l, t)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  )
}

function wordsFor(l: Label, t: (en: string, id: string) => string) {
  const map: Record<Label, [string, string]> = {
    very_good: ['very good', 'sangat baik'],
    good: ['good', 'baik'],
    neutral: ['okay', 'biasa'],
    low: ['low', 'kurang baik'],
    very_low: ['heavy', 'berat'],
    unknown: ['not sure', 'belum tahu'],
  }
  return t(...map[l])
}
