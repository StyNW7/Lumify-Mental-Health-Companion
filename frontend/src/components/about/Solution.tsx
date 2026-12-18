import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Check, HeartHandshake, Loader2, RefreshCw } from 'lucide-react'
import { aboutFeatures, guardianFeature, pillarMeta } from '../../lib/aboutTour'
import type { AboutFeature, Pillar } from '../../lib/aboutTour'
import { cn } from '../../lib/cn'
import { Reveal } from '../ui/Brand'
import { Chapter, Glow, Title, useOpenFeature } from './shared'
import { useLang } from '../../i18n'

const pillarStyle: Record<Pillar, { node: string; soft: string; text: string; stroke: string; dot: string; border: string }> = {
  detect: { node: 'bg-brown-600 text-cream', soft: 'bg-brown-100 text-brown-700', text: 'text-brown-600', stroke: 'stroke-brown-400', dot: 'bg-brown-500', border: 'border-brown-300' },
  support: { node: 'bg-apricot text-white', soft: 'bg-apricot-100 text-apricot-800', text: 'text-apricot-700', stroke: 'stroke-apricot', dot: 'bg-apricot', border: 'border-apricot-300' },
  grow: { node: 'bg-sage text-white', soft: 'bg-sage-soft text-sage-deep', text: 'text-sage-deep', stroke: 'stroke-sage', dot: 'bg-sage', border: 'border-sage/50' },
}

const COUNT = aboutFeatures.length
const angleOf = (i: number) => -90 + (i * 360) / COUNT

/** Arc from one node angle to another, on a circle of radius r centred at 50,50. */
function arc(from: number, to: number, r: number) {
  const rad = (a: number) => (a * Math.PI) / 180
  const p = (a: number) => `${50 + r * Math.cos(rad(a))} ${50 + r * Math.sin(rad(a))}`
  const large = to - from > 180 ? 1 : 0
  return `M ${p(from)} A ${r} ${r} 0 ${large} 1 ${p(to)}`
}

export function SolutionChapter({ initialId }: { initialId?: string | null }) {
  const { t } = useLang()
  const start = Math.max(0, aboutFeatures.findIndex((f) => f.id === initialId))
  const [index, setIndex] = useState(start)
  const feature = aboutFeatures[index]
  const sectionRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  const go = (next: number) => setIndex((next + COUNT) % COUNT)

  // Arrow keys move around the ring while it is on screen.
  useEffect(() => {
    const node = sectionRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!inView) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select')) return
      if (event.key === 'ArrowRight') setIndex((i) => (i + 1) % COUNT)
      if (event.key === 'ArrowLeft') setIndex((i) => (i - 1 + COUNT) % COUNT)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inView])

  // Pillar arcs span the angles of their nodes.
  const span = (pillar: Pillar) => {
    const ids = aboutFeatures.map((f, i) => (f.pillar === pillar ? i : -1)).filter((i) => i >= 0)
    const step = 360 / COUNT
    return { from: angleOf(ids[0]) - step * 0.42, to: angleOf(ids[ids.length - 1]) + step * 0.42, mid: angleOf((ids[0] + ids[ids.length - 1]) / 2) }
  }

  return (
    <Chapter id="solution" className="border-t border-line bg-gradient-to-b from-cream-tint/70 to-background py-20 lg:py-28">
      <div className="container-lumify" ref={sectionRef}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <Reveal>
            <Title>
              {t('Three steps. ', 'Tiga langkah. ')}
              <Glow>{t('One companion', 'Satu teman')}</Glow>
              {t(' for every hard moment.', ' untuk setiap momen sulit.')}
            </Title>
          </Reveal>
          <Reveal delay={80}>
            <p className="text-base leading-relaxed text-ink-secondary sm:text-lg">
              {t(
                'Every feature answers a moment in Joy’s day. Pick one to see how, then open it live. A tour bar keeps your place, so you can come back and continue to the next.',
                'Setiap fitur menjawab satu momen dalam hari Joy. Pilih satu untuk melihat caranya, lalu buka langsung. Bar tur menyimpan posisimu, jadi kamu bisa kembali dan lanjut ke fitur berikutnya.',
              )}
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
          {/* The ring (tablet and up) */}
          <div className="hidden sm:block">
            <div className="relative mx-auto aspect-square w-full max-w-[560px]">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <circle cx="50" cy="50" r="38" fill="none" strokeWidth="0.25" className="stroke-line-strong" strokeDasharray="0.8 1.2" />
                {(['detect', 'support', 'grow'] as const).map((pillar) => {
                  const s = span(pillar)
                  return (
                    <path
                      key={pillar}
                      d={arc(s.from, s.to, 46.5)}
                      fill="none"
                      strokeWidth={feature.pillar === pillar ? 1.6 : 0.9}
                      strokeLinecap="round"
                      className={cn(pillarStyle[pillar].stroke, 'transition-all duration-500', feature.pillar === pillar ? 'opacity-100' : 'opacity-40')}
                    />
                  )
                })}
                {/* Spoke to the selected feature */}
                <line
                  x1="50"
                  y1="50"
                  x2={50 + 38 * Math.cos((angleOf(index) * Math.PI) / 180)}
                  y2={50 + 38 * Math.sin((angleOf(index) * Math.PI) / 180)}
                  strokeWidth="0.35"
                  strokeDasharray="1 1"
                  className={cn(pillarStyle[feature.pillar].stroke, 'transition-all duration-500')}
                />
              </svg>

              {(['detect', 'support', 'grow'] as const).map((pillar) => {
                const s = span(pillar)
                const r = 50.5
                const left = 50 + r * Math.cos((s.mid * Math.PI) / 180)
                const top = 50 + r * Math.sin((s.mid * Math.PI) / 180)
                return (
                  <span
                    key={pillar}
                    className={cn('absolute -translate-x-1/2 -translate-y-1/2 rounded-full border bg-surface px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] shadow-card', pillarStyle[pillar].text, pillarStyle[pillar].border)}
                    style={{ left: `${left}%`, top: `${top}%` }}
                  >
                    {t(pillarMeta[pillar].label)}
                  </span>
                )
              })}

              {/* Centre */}
              <div className="absolute left-1/2 top-1/2 flex h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-gradient-to-br from-apricot-100 via-surface to-cream shadow-lift ring-8 ring-apricot-100/50">
                <img src="/images/brand/lumify-bear.webp" alt="" className="h-[58%] w-[58%] object-contain" draggable={false} />
                <span className="font-brand text-sm font-semibold text-brown-dark sm:text-base">Lumify</span>
              </div>

              {aboutFeatures.map((f, i) => {
                const a = (angleOf(i) * Math.PI) / 180
                const left = 50 + 38 * Math.cos(a)
                const top = 50 + 38 * Math.sin(a)
                const selected = i === index
                const style = pillarStyle[f.pillar]
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-pressed={selected}
                    aria-label={`${i + 1}. ${t(f.title)}`}
                    className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
                    style={{ left: `${left}%`, top: `${top}%` }}
                  >
                    <span
                      className={cn(
                        'relative flex h-11 w-11 items-center justify-center rounded-full border shadow-card transition-all duration-300 ease-lumify md:h-12 md:w-12',
                        selected ? cn(style.node, 'scale-[1.18] border-transparent shadow-lift') : 'border-line bg-surface text-brown group-hover:-translate-y-0.5 group-hover:border-apricot-300 group-hover:shadow-soft',
                      )}
                    >
                      <f.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      {selected ? (
                        <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brown-dark text-[10px] font-bold text-cream tabular">{i + 1}</span>
                      ) : null}
                    </span>
                    <span className={cn('whitespace-nowrap rounded-full px-1.5 text-[11px] font-semibold transition-colors', selected ? 'bg-surface text-brown-dark shadow-card' : 'text-ink-muted group-hover:text-brown-dark')}>
                      {t(f.short)}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-center text-xs text-ink-muted">{t('Tip: use ← → to move between features', 'Tips: pakai ← → untuk berpindah fitur')}</p>
          </div>

          {/* Phones: grouped chips instead of the ring */}
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:hidden">
            {aboutFeatures.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={i === index}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition',
                  i === index ? cn(pillarStyle[f.pillar].node, 'border-transparent') : 'border-line bg-surface text-brown-dark',
                )}
              >
                <f.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {t(f.short)}
              </button>
            ))}
          </div>

          <FeatureCard feature={feature} index={index} onGo={go} />
        </div>

        {/* The loop */}
        <Reveal delay={60}>
          <div className="mt-16 text-center">
            <p className="text-sm font-semibold text-brown-dark">{t('One loop that keeps turning', 'Satu siklus yang terus berputar')}</p>
            <ol className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {(['detect', 'support', 'grow'] as const).map((pillar, i) => (
                <li key={pillar} className="flex items-center gap-2 sm:gap-3">
                  <span className={cn('rounded-full px-4 py-2 text-sm font-semibold', pillarStyle[pillar].soft)}>
                    {t(pillarMeta[pillar].label)} <span className="hidden font-normal sm:inline">· {t(pillarMeta[pillar].verb)}</span>
                  </span>
                  {i < 2 ? <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden="true" /> : <RefreshCw className="h-4 w-4 text-apricot" aria-hidden="true" />}
                </li>
              ))}
            </ol>
            <p className="mx-auto mt-4 max-w-xl text-sm text-ink-secondary">
              {t('Every check-in sharpens the picture, and every insight suggests the next small step.', 'Setiap check-in mempertajam gambaran, dan setiap insight menyarankan langkah kecil berikutnya.')}
            </p>
          </div>
        </Reveal>

        <GuardianCard />
      </div>
    </Chapter>
  )
}

function FeatureCard({ feature, index, onGo }: { feature: AboutFeature; index: number; onGo: (i: number) => void }) {
  const { t } = useLang()
  const { open, busy, error, signedIn, profile } = useOpenFeature()
  const style = pillarStyle[feature.pillar]
  const asDemo = !signedIn || (profile?.demo && !profile.roles.includes('user'))
  const prev = aboutFeatures[(index - 1 + COUNT) % COUNT]
  const next = aboutFeatures[(index + 1) % COUNT]
  return (
    <article className={cn('overflow-hidden rounded-[28px] border-2 bg-surface shadow-lift transition-colors duration-500', style.border)} aria-live="polite">
      <div key={feature.id} className="animate-fade-up p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className={cn('rounded-full px-2.5 py-1 tabular', style.node)}>
            {t('Feature', 'Fitur')} {String(index + 1).padStart(2, '0')} / {COUNT}
          </span>
          <span className={cn('rounded-full px-2.5 py-1', style.soft)}>
            {t(pillarMeta[feature.pillar].label)} · {t(pillarMeta[feature.pillar].verb)}
          </span>
        </div>
        <h3 className="mt-4 flex items-center gap-3 text-[26px] font-semibold leading-tight tracking-headline text-brown-dark sm:text-[30px]">
          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', style.soft)}>
            <feature.icon className="h-5 w-5" aria-hidden="true" />
          </span>
          {t(feature.title)}
        </h3>
        <div className="mt-5 rounded-2xl border border-apricot-200 bg-apricot-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-apricot-700">
            {t('Joy’s moment', 'Momen Joy')} · {t(feature.moment)}
          </p>
          <p className="mt-1.5 font-serif text-lg italic leading-snug text-brown-dark">{t(feature.quote)}</p>
        </div>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-secondary">{t(feature.body)}</p>
        <ul className="mt-4 space-y-2">
          {feature.points.map((point) => (
            <li key={point.en} className="flex items-start gap-2.5 text-sm text-brown-dark">
              <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', style.node)}>
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              {t(point)}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => void open(feature.path, 'user', feature.id)}
          disabled={!!busy}
          className="group mt-7 inline-flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-b from-apricot-400 to-apricot px-6 text-sm font-semibold text-white shadow-apricot-glow transition hover:-translate-y-px hover:brightness-105 disabled:opacity-70"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {t('Open', 'Buka')} {t(feature.title)}
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          {asDemo
            ? t('Opens instantly as the demo account Nadia. Your place here is saved.', 'Langsung terbuka sebagai akun demo Nadia. Posisimu di sini tersimpan.')
            : t('Your place here is saved: come back in one click.', 'Posisimu di sini tersimpan: kembali dengan satu klik.')}
        </p>
        {error ? <p role="alert" className="mt-2 text-xs text-terracotta-dark">{error}</p> : null}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-6">
        <button type="button" onClick={() => onGo(index - 1)} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-medium text-ink-secondary transition hover:bg-muted hover:text-brown-dark">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden max-w-[110px] truncate sm:inline">{t(prev.short)}</span>
        </button>
        <div className="flex items-center gap-1" aria-hidden="true">
          {aboutFeatures.map((f, i) => (
            <span key={f.id} className={cn('h-1.5 rounded-full transition-all duration-300', i === index ? cn('w-5', style.dot) : 'w-1.5 bg-line-strong')} />
          ))}
        </div>
        <button type="button" onClick={() => onGo(index + 1)} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-brown-dark transition hover:bg-muted">
          <span className="hidden max-w-[110px] truncate sm:inline">{t(next.short)}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

function GuardianCard() {
  const { t } = useLang()
  const { open, busy, error } = useOpenFeature()
  return (
    <Reveal delay={80}>
      <div className="mesh-deep grain relative mt-14 overflow-hidden rounded-[28px] bg-gradient-to-br from-brown-700 to-brown-900 p-6 text-cream shadow-float sm:p-8">
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream/10 text-[#EFC08A]">
              <guardianFeature.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-cream/60">{t('Plus · for families', 'Plus · untuk keluarga')}</p>
              <h3 className="mt-1 text-2xl font-semibold">{t('Guardian view', 'Tampilan pendamping')}</h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-cream/75">
                {t(
                  'A parent or guardian sees only what the user switches on: a wellbeing pulse, a mood trend, safety alerts. Never chats or journals. Support without surveillance.',
                  'Orang tua atau pendamping hanya melihat yang dinyalakan pengguna: denyut kesejahteraan, tren mood, peringatan keamanan. Tidak pernah chat atau jurnal. Mendampingi tanpa mengawasi.',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void open(guardianFeature.path, 'guardian')}
            disabled={!!busy}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-cream px-5 text-sm font-semibold text-brown-900 transition hover:-translate-y-px hover:bg-white disabled:opacity-70"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <HeartHandshake className="h-4 w-4" aria-hidden="true" />}
            {t('Open as Ratna, Nadia’s mother', 'Buka sebagai Ratna, ibu Nadia')}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {error ? <p role="alert" className="relative mt-3 text-xs text-[#EFC08A]">{error}</p> : null}
      </div>
    </Reveal>
  )
}
