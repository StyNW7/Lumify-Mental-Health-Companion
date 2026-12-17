import { useEffect, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Button } from '../ui/Button'
import { useLang } from '../../i18n'

const senses = [
  { count: 5, sense: 'see', title: { en: '5 things you can see', id: '5 hal yang bisa kamu lihat' }, hint: { en: 'Look around. Name five things you can see.', id: 'Lihat sekelilingmu. Sebutkan lima hal yang kamu lihat.' } },
  { count: 4, sense: 'touch', title: { en: '4 things you can touch', id: '4 hal yang bisa kamu sentuh' }, hint: { en: 'Notice four things you can feel or touch.', id: 'Rasakan empat hal yang bisa kamu sentuh.' } },
  { count: 3, sense: 'hear', title: { en: '3 things you can hear', id: '3 hal yang bisa kamu dengar' }, hint: { en: 'Listen for three sounds, near or far.', id: 'Dengarkan tiga suara, dekat atau jauh.' } },
  { count: 2, sense: 'smell', title: { en: '2 things you can smell', id: '2 hal yang bisa kamu cium' }, hint: { en: 'Find two things you can smell.', id: 'Temukan dua aroma di sekitarmu.' } },
  { count: 1, sense: 'taste', title: { en: '1 thing you can taste', id: '1 hal yang bisa kamu kecap' }, hint: { en: 'Notice one thing you can taste.', id: 'Rasakan satu rasa di mulutmu.' } },
]

/** Interactive 5-4-3-2-1 grounding: one sense at a time, at your own pace. */
export function GroundingSteps() {
  const [done, setDone] = useState(0)
  const { t } = useLang()
  const finished = done >= senses.length
  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-xs font-semibold text-ink-muted">
        <span>{t('Progress', 'Progres')}</span>
        <span className="tabular">
          {Math.min(done, senses.length)} / {senses.length}
        </span>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gradient-to-r from-apricot-300 to-apricot transition-all duration-500 ease-lumify"
          style={{ width: `${(done / senses.length) * 100}%` }}
        />
      </div>
      <ol className="space-y-2.5">
        {senses.map((step, index) => {
          const state = index < done ? 'done' : index === done ? 'current' : 'next'
          return (
            <li key={step.sense}>
              <button
                type="button"
                disabled={state !== 'current'}
                onClick={() => setDone(index + 1)}
                className={cn(
                  'flex w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all duration-300 ease-lumify',
                  state === 'done' && 'border-sage/30 bg-sage-soft',
                  state === 'current' && 'border-apricot-300 bg-apricot-50 shadow-soft hover:-translate-y-0.5',
                  state === 'next' && 'border-line bg-surface opacity-60',
                )}
              >
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-serif text-xl',
                    state === 'done' ? 'bg-sage text-white' : 'bg-cream text-brown-dark',
                  )}
                >
                  {state === 'done' ? <Check className="h-5 w-5" aria-hidden="true" /> : step.count}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-brown-dark">
                    {t(step.title)}
                  </span>
                  <span className="block text-xs text-ink-secondary">{t(step.hint)}</span>
                  {state === 'current' ? (
                    <span className="mt-1.5 block text-xs font-semibold text-apricot-700">{t('Tap here when done', 'Ketuk di sini jika sudah')}</span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {finished ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-4">
          <p className="text-sm font-medium text-brown-dark">{t('Well done. You are here, right now.', 'Bagus sekali. Kamu ada di sini, saat ini.')}</p>
          <Button variant="secondary" size="sm" onClick={() => setDone(0)}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Again', 'Ulangi')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

const phases = [
  { label: { en: 'Breathe in', id: 'Tarik napas' }, seconds: 4, grow: true },
  { label: { en: 'Hold', id: 'Tahan' }, seconds: 4, grow: true },
  { label: { en: 'Breathe out', id: 'Hembuskan' }, seconds: 6, grow: false },
]

/** Calm visual breathing: 4 in, 4 hold, 6 out. Optional minute timer. */
export function BreathingCircle({ minutes }: { minutes?: number }) {
  const [phase, setPhase] = useState(2)
  const { t } = useLang()
  const [left, setLeft] = useState(minutes ? minutes * 60 : 0)
  const running = !minutes || left > 0
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(
      () => setPhase((p) => (p + 1) % phases.length),
      phase === 2 && left === (minutes ?? 0) * 60 ? 500 : phases[phase].seconds * 1000,
    )
    return () => window.clearTimeout(timer)
  }, [phase, running, left, minutes])
  useEffect(() => {
    if (!minutes || left <= 0) return
    const timer = window.setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [left, minutes])
  const current = phases[phase]
  return (
    <div className="flex flex-col items-center py-2">
      <div className="relative flex h-44 w-44 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-cream" aria-hidden="true" />
        <span
          aria-hidden="true"
          className={cn(
            'absolute inset-3 rounded-full bg-gradient-to-br from-custard-soft to-apricot-200 transition-transform ease-in-out',
            running && current.grow ? 'scale-100' : 'scale-[0.6]',
          )}
          style={{ transitionDuration: `${current.seconds * 1000}ms` }}
        />
        <span className="relative text-center text-sm font-semibold text-brown-dark" aria-live="polite">
          {running ? t(current.label) : t('Nicely done', 'Bagus sekali')}
        </span>
      </div>
      {minutes ? (
        <div className="mt-3 flex items-center gap-3">
          <span className="text-xs text-ink-muted tabular">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </span>
          {!running ? (
            <Button size="sm" variant="secondary" onClick={() => setLeft(minutes * 60)}>
              {t('Start again', 'Mulai lagi')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
