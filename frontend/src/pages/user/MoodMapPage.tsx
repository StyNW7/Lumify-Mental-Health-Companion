import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  Cross,
  Info,
  Lightbulb,
  MapPin,
  MessagesSquare,
  Minus,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Controls'
import { useToast } from '../../context/ToastContext'
import { useLang } from '../../i18n'
import { cn } from '../../lib/cn'
import { moodByValue, moodGradient, moodScale } from '../../lib/mood'
import type { MoodLevel } from '../../lib/mood'
import { readStorage, writeStorage } from '../../lib/storage'
import {
  K_ANON,
  MIN_CELL,
  cities,
  distributionFor,
  emptyDistribution,
  heavyMoods,
  indexOf,
  services,
  totalOf,
} from '../../content/moodmap'
import type { Distribution, Range } from '../../content/moodmap'
import type { CityStat } from '../../components/community/MoodMap'

const MoodMap = lazy(() => import('../../components/community/MoodMap').then((m) => ({ default: m.MoodMap })))

const MINE_KEY = 'lumify.moodmap.mine'
type Filter = MoodLevel | 'all'

function buildStats(range: Range, filter: Filter, mine: { cityId: string; mood: MoodLevel } | null): CityStat[] {
  return cities.map((city) => {
    const dist: Distribution = { ...distributionFor(city, range) }
    if (mine && mine.cityId === city.id) dist[mine.mood] += 1
    const total = totalOf(dist)
    const count = filter === 'all' ? total : dist[filter]
    return {
      city,
      dist,
      total,
      index: indexOf(dist),
      hidden: total < K_ANON,
      count,
      share: filter === 'all' ? 1 : count / Math.max(1, total),
    }
  })
}

function sumOf(stats: CityStat[]) {
  const d = emptyDistribution()
  for (const s of stats) if (!s.hidden) for (const m of moodScale) d[m.value] += s.dist[m.value]
  return d
}

export default function MoodMapPage() {
  const { t, locale } = useLang()
  const { toast } = useToast()
  const [range, setRange] = useState<Range>('7d')
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showServices, setShowServices] = useState(false)
  const [mine, setMine] = useState<{ cityId: string; mood: MoodLevel; at: number } | null>(() => readStorage(MINE_KEY, null))
  const [shareCity, setShareCity] = useState(mine?.cityId ?? 'jakarta')
  const [shareMood, setShareMood] = useState<MoodLevel | null>(null)

  const stats = useMemo(() => buildStats(range, filter, mine), [range, filter, mine])
  // The 30-day picture is the baseline every change is compared against.
  const baseline = useMemo(() => buildStats('30d', filter, mine), [filter, mine])
  const visible = stats.filter((s) => !s.hidden)

  const national = useMemo(() => {
    const dist = sumOf(stats)
    const base = sumOf(baseline)
    const total = totalOf(dist)
    const share = (d: Distribution, m: Filter) => (m === 'all' ? 1 : d[m] / Math.max(1, totalOf(d)))
    return {
      dist,
      total,
      index: indexOf(dist),
      baseIndex: indexOf(base),
      share: share(dist, filter),
      baseShare: share(base, filter),
      heavyShare: (dist.low + dist.very_low) / Math.max(1, total),
    }
  }, [stats, baseline, filter])

  const selected = stats.find((s) => s.city.id === selectedId) ?? null
  const selectedBase = baseline.find((s) => s.city.id === selectedId) ?? null
  const lo = Math.min(...visible.map((s) => s.index))
  const hi = Math.max(...visible.map((s) => s.index))
  const toneOf = (s: CityStat) => moodGradient(hi === lo ? 0.5 : (s.index - lo) / (hi - lo))
  const pct = (v: number) => `${Math.round(v * 100)}%`

  // Rankings follow the filter: wellbeing index for all moods, the mood's share otherwise.
  const metric = (s: CityStat) => (filter === 'all' ? s.index : s.share)
  const ranked = [...visible].sort((a, b) => metric(b) - metric(a))
  const top = ranked.slice(0, 5)
  const bottom = [...ranked].reverse().slice(0, 5)

  // What changed versus the 30-day baseline, with the written reason for each city.
  const changes = cities
    .map((city) => {
      const cur = stats.find((s) => s.city.id === city.id)!
      const base = baseline.find((s) => s.city.id === city.id)!
      return { city, cur, delta: cur.hidden ? null : cur.index - base.index }
    })
    .filter((c) => c.delta !== null && c.delta !== 0)
    .sort((a, b) => Math.abs(b.delta!) - Math.abs(a.delta!) || Math.abs(b.city.week.shift) - Math.abs(a.city.week.shift))
    .slice(0, 6)

  const hiddenCount = stats.length - visible.length
  const provinces = new Set(visible.map((s) => s.city.province)).size
  const mineCity = mine ? cities.find((c) => c.id === mine.cityId) ?? null : null
  const rangeLabel = { today: t('today', 'hari ini'), '7d': t('the last 7 days', '7 hari terakhir'), '30d': t('the last 30 days', '30 hari terakhir') }[range]

  const nearestServices = (lat: number, lng: number) =>
    [...services]
      .map((h) => ({ ...h, km: Math.round(Math.hypot((h.lat - lat) * 111, (h.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180))) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3)

  /* ---------- Plain-language reading of the current view ---------- */
  const insight: string[] = []
  if (visible.length) {
    if (filter === 'all') {
      const [best, worst] = [ranked[0], ranked[ranked.length - 1]]
      insight.push(
        t(
          `Over ${rangeLabel}, ${best.city.name} feels lightest (index ${best.index}) and ${worst.city.name} heaviest (${worst.index}).`,
          `Dalam ${rangeLabel}, ${best.city.name} terasa paling ringan (indeks ${best.index}) dan ${worst.city.name} paling berat (${worst.index}).`,
        ),
      )
      insight.push(t(`${worst.city.name}: ${worst.city.driver.en}`, `${worst.city.name}: ${worst.city.driver.id}`))
    } else {
      const mood = moodByValue[filter]
      const [most, least] = [ranked[0], ranked[ranked.length - 1]]
      insight.push(
        t(
          `“${mood.label.en}” makes up ${pct(national.share)} of check-ins nationally over ${rangeLabel}. It is most common in ${most.city.name} (${pct(most.share)}) and least common in ${least.city.name} (${pct(least.share)}).`,
          `“${mood.label.id}” mencakup ${pct(national.share)} check-in secara nasional dalam ${rangeLabel}. Paling sering di ${most.city.name} (${pct(most.share)}) dan paling jarang di ${least.city.name} (${pct(least.share)}).`,
        ),
      )
      const city = heavyMoods.includes(filter) ? most.city : least.city
      insight.push(t(`Why ${city.name}? ${city.driver.en}`, `Mengapa ${city.name}? ${city.driver.id}`))
    }
    if (range !== '30d' && changes[0]) {
      const c = changes[0]
      insight.push(
        t(
          `Biggest change vs. the 30-day picture: ${c.city.name} (${c.delta! > 0 ? '+' : ''}${c.delta} points) — ${c.city.week.reason.en}`,
          `Perubahan terbesar dibanding 30 hari: ${c.city.name} (${c.delta! > 0 ? '+' : ''}${c.delta} poin) — ${c.city.week.reason.id}`,
        ),
      )
    }
  }

  return (
    <>
      <PageHeader
        title={t('MoodMap Indonesia', 'MoodMap Indonesia')}
        description={t(
          'See how people across Indonesia are feeling, anonymously. Filter by mood and time to see where each feeling is most common, and why.',
          'Lihat perasaan orang-orang di seluruh Indonesia secara anonim. Filter berdasarkan mood dan waktu untuk melihat di mana tiap perasaan paling sering muncul, dan mengapa.',
        )}
        action={
          <Link
            to="/app/user/community"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-brown-dark shadow-card transition hover:border-apricot-300"
          >
            <MessagesSquare className="h-4 w-4 text-apricot-700" aria-hidden="true" />
            {t('Talk about it in Community', 'Ceritakan di Komunitas')}
          </Link>
        }
      />

      {/* Banner: the deep brown panel used across Lumify, not a one-off gradient. */}
      <section className="mesh-deep grain relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-brown-600 via-brown-800 to-brown-900 text-cream shadow-lift">
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-eyebrow text-[#E9C99C]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              MoodMap Indonesia
            </p>
            <h2 className="mt-2 font-serif text-[30px] leading-tight sm:text-[38px]">{t('The emotional weather of Indonesia', 'Cuaca emosi Indonesia')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-cream/80">
              {t(
                `Anonymous check-ins grouped by city. Nobody can be identified, and a city with fewer than ${K_ANON} check-ins in a period is never shown.`,
                `Check-in anonim yang dikelompokkan per kota. Tidak ada yang bisa dikenali, dan kota dengan kurang dari ${K_ANON} check-in dalam satu periode tidak ditampilkan.`,
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                `${visible.length}/${cities.length} ${t('cities shown', 'kota tampil')}`,
                `${provinces} ${t('provinces', 'provinsi')}`,
                `${national.total.toLocaleString(locale)} ${t('check-ins', 'check-in')}`,
              ].map((chip) => (
                <span key={chip} className="rounded-full border border-cream/15 bg-cream/10 px-3.5 py-1.5 text-sm font-medium text-cream/90">
                  {chip}
                </span>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 items-end gap-6 rounded-3xl border border-cream/10 bg-cream/[0.06] px-6 py-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-eyebrow text-cream/60">{t('National index', 'Indeks nasional')}</p>
              <p className="mt-1 font-serif text-[56px] leading-none tabular" style={{ color: moodGradient(national.index / 100) }}>
                {national.index}
              </p>
            </div>
            <div className="pb-1 text-sm">
              <Delta value={national.index - national.baseIndex} show={range !== '30d'} dark />
              <p className="mt-1 text-xs text-cream/60">{t('vs. 30-day picture', 'vs. gambaran 30 hari')}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Controls */}
        <div className="space-y-5">
          <Card padding="md">
            <p className="mb-2 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Time range', 'Rentang waktu')}</p>
            <Tabs<Range>
              size="sm"
              className="w-full"
              value={range}
              onChange={setRange}
              tabs={[
                { value: 'today', label: t('Today', 'Hari ini') },
                { value: '7d', label: t('7 days', '7 hari') },
                { value: '30d', label: t('30 days', '30 hari') },
              ]}
            />
            <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Filter by mood', 'Filter mood')}</p>
            <div className="space-y-1.5">
              <FilterRow
                active={filter === 'all'}
                onClick={() => setFilter('all')}
                color="linear-gradient(90deg,#B5654F,#E2BE6E,#6F9A6B)"
                label={t('All moods', 'Semua mood')}
                value={national.total.toLocaleString(locale)}
              />
              {moodScale.map((m) => (
                <FilterRow
                  key={m.value}
                  active={filter === m.value}
                  onClick={() => setFilter(m.value)}
                  color={m.color}
                  label={t(m.label)}
                  value={pct(national.dist[m.value] / Math.max(1, national.total))}
                />
              ))}
            </div>
            <label className="mt-5 flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-muted px-3.5 py-2.5 text-sm text-brown-dark">
              <span className="flex items-center gap-2">
                <Cross className="h-4 w-4 text-terracotta" aria-hidden="true" />
                {t('Mental health hospitals', 'Rumah sakit jiwa')}
              </span>
              <input type="checkbox" className="h-4 w-4 accent-[#B5654F]" checked={showServices} onChange={(e) => setShowServices(e.target.checked)} />
            </label>
          </Card>

          <Card padding="md">
            {filter === 'all' ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('National mood mix', 'Komposisi mood nasional')}</p>
                <DistributionBar dist={national.dist} className="mt-3" />
                <ul className="mt-3 space-y-1.5 text-xs">
                  {moodScale.map((m) => (
                    <li key={m.value} className="flex items-center gap-2 text-ink-secondary">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} aria-hidden="true" />
                      <span className="flex-1">{t(m.label)}</span>
                      <span className="tabular text-ink-muted">{national.dist[m.value].toLocaleString(locale)}</span>
                      <span className="w-9 text-right font-semibold text-brown-dark tabular">{pct(national.dist[m.value] / Math.max(1, national.total))}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs text-ink-secondary">
                  {t(
                    `${pct(national.heavyShare)} of check-ins are low or heavy.`,
                    `${pct(national.heavyShare)} check-in bernada rendah atau berat.`,
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Share nationally', 'Porsi nasional')}</p>
                <div className="mt-2 flex items-end justify-between gap-3">
                  <p className="font-serif text-[48px] leading-none tabular" style={{ color: moodByValue[filter].color }}>
                    {pct(national.share)}
                  </p>
                  <Delta value={Math.round((national.share - national.baseShare) * 100)} unit=" pp" show={range !== '30d'} invert={heavyMoods.includes(filter)} />
                </div>
                <p className="mt-2 text-xs text-ink-secondary">
                  {national.dist[filter].toLocaleString(locale)} {t(`“${moodByValue[filter].label.en}” check-ins in ${rangeLabel}`, `check-in “${moodByValue[filter].label.id}” dalam ${rangeLabel}`)}
                </p>
              </>
            )}
          </Card>
        </div>

        {/* Map */}
        <div className="space-y-5">
          <Card padding="none" className="relative h-[460px] overflow-hidden sm:h-[560px]">
            <Suspense fallback={<div className="skeleton h-full w-full rounded-none" />}>
              <MoodMap
                stats={stats}
                filter={filter}
                selected={selected?.city ?? null}
                onSelect={setSelectedId}
                showServices={showServices}
                mine={mine && mineCity ? { city: mineCity, mood: mine.mood } : null}
              />
            </Suspense>
            <div className="pointer-events-none absolute bottom-3 left-3 z-[500] max-w-[calc(100%-1.5rem)] rounded-2xl border border-line bg-surface/90 px-3.5 py-2.5 shadow-soft backdrop-blur">
              {filter === 'all' ? (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Wellbeing index', 'Indeks kesejahteraan')}</p>
                  <div className="mt-1.5 h-2 w-48 rounded-full" style={{ background: 'linear-gradient(90deg,#B5654F,#DA8A4E,#E2BE6E,#A3B567,#6F9A6B)' }} />
                  <div className="mt-1 flex justify-between text-[10px] text-ink-secondary tabular">
                    <span>{t('heavier', 'lebih berat')} · {lo}</span>
                    <span>{hi} · {t('lighter', 'lebih ringan')}</span>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-eyebrow text-ink-muted">
                    {t(`Share of “${moodByValue[filter].label.en}”`, `Porsi “${moodByValue[filter].label.id}”`)}
                  </p>
                  <div
                    className="mt-1.5 h-2 w-48 rounded-full"
                    style={{ background: `linear-gradient(90deg, ${moodByValue[filter].color}33, ${moodByValue[filter].color})` }}
                  />
                  <div className="mt-1 flex justify-between text-[10px] text-ink-secondary tabular">
                    <span>{pct(Math.min(...visible.map((s) => s.share)))}</span>
                    <span>{pct(Math.max(...visible.map((s) => s.share)))}</span>
                  </div>
                </>
              )}
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-ink-secondary">
                {hiddenCount ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border border-dashed border-ink-muted bg-ink-faint" aria-hidden="true" />
                    {t(`Hidden (< ${K_ANON})`, `Disembunyikan (< ${K_ANON})`)}
                  </span>
                ) : null}
                {showServices ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="flex h-3 w-3 items-center justify-center rounded-[4px] border border-terracotta text-[9px] font-bold text-terracotta">+</span>
                    {t('Mental health hospital', 'RS jiwa')}
                  </span>
                ) : null}
              </div>
            </div>
            <a
              href="#method"
              className="absolute right-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-3 py-1.5 text-[11px] font-medium text-ink-secondary shadow-soft backdrop-blur transition hover:text-brown-dark"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Prototype data · how it works', 'Data prototipe · cara kerja')}
            </a>
          </Card>

          {/* Plain-language reading */}
          {insight.length ? (
            <Card padding="md" tone="cream" className="mesh-warm">
              <h3 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
                <Lightbulb className="h-4 w-4 text-apricot-700" aria-hidden="true" />
                {t('What the map is saying', 'Apa kata peta ini')}
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-ink">
                {insight.map((line) => (
                  <li key={line} className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-apricot" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Detail row */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card padding="lg">
          {selected && selected.hidden ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <ShieldCheck className="h-8 w-8 text-sage-deep" aria-hidden="true" />
              <p className="mt-3 font-semibold text-brown-dark">{selected.city.name}</p>
              <p className="mt-1 max-w-xs text-sm text-ink-secondary">
                {t(
                  `Only ${selected.total} check-ins ${rangeLabel}. Below ${K_ANON}, we hide a city so nobody can be recognised. Try “7 days”.`,
                  `Hanya ${selected.total} check-in ${rangeLabel}. Di bawah ${K_ANON}, kota disembunyikan agar tidak ada yang bisa dikenali. Coba “7 hari”.`,
                )}
              </p>
            </div>
          ) : selected ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">{selected.city.province}</p>
                  <h3 className="mt-0.5 text-xl font-semibold text-brown-dark">{selected.city.name}</h3>
                  <p className="text-xs text-ink-muted">
                    {selected.total.toLocaleString(locale)} {t('anonymous check-ins', 'check-in anonim')} · {rangeLabel}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-serif text-[40px] leading-none tabular" style={{ color: toneOf(selected) }}>
                    {selected.index}
                  </p>
                  <p className="text-[11px] text-ink-muted">{t('index', 'indeks')}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {moodScale.map((m) => {
                  const n = selected.dist[m.value]
                  const share = n / Math.max(1, selected.total)
                  return (
                    <li
                      key={m.value}
                      className={cn('grid grid-cols-[84px_minmax(0,1fr)_64px] items-center gap-2 rounded-lg px-1 text-xs', filter === m.value && 'bg-muted py-1')}
                    >
                      <span className="text-ink-secondary">{t(m.label)}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-muted-deep">
                        <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${share * 100}%`, background: m.color }} />
                      </span>
                      <span className="text-right font-semibold text-brown-dark tabular">
                        {pct(share)} <span className="font-normal text-ink-muted">({n < MIN_CELL ? `<${MIN_CELL}` : n})</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-4 space-y-2 rounded-2xl bg-muted p-3.5 text-xs leading-relaxed text-ink-secondary">
                <p>
                  <b className="text-brown-dark">{t('Usual pattern:', 'Pola biasa:')}</b> {t(selected.city.driver)}
                </p>
                {range !== '30d' && selectedBase ? (
                  <p className="flex flex-wrap items-center gap-1.5">
                    <b className="text-brown-dark">{t('This period:', 'Periode ini:')}</b>
                    <Delta value={selected.index - selectedBase.index} show />
                    <span>{t(selected.city.week.reason)}</span>
                  </p>
                ) : null}
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Nearest services', 'Layanan terdekat')}</p>
              <ul className="mt-2 space-y-1.5">
                {nearestServices(selected.city.lat, selected.city.lng).map((h) => (
                  <li key={h.name} className="flex items-center gap-2 text-sm text-brown-dark">
                    <Cross className="h-3.5 w-3.5 shrink-0 text-terracotta" aria-hidden="true" />
                    <span className="flex-1 truncate">{h.name}</span>
                    <span className="text-xs text-ink-muted tabular">±{h.km} km</span>
                  </li>
                ))}
              </ul>
              <Link to="/app/user/support#finder" className="mt-3 inline-block text-xs font-semibold text-apricot-700 underline underline-offset-4">
                {t('Find a professional near you →', 'Cari tenaga profesional terdekat →')}
              </Link>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <MapPin className="h-8 w-8 text-apricot" aria-hidden="true" />
              <p className="mt-3 font-semibold text-brown-dark">{t('Pick a city on the map', 'Pilih kota di peta')}</p>
              <p className="mt-1 max-w-xs text-sm text-ink-secondary">
                {t('See its mood mix, why it looks that way, and the nearest mental health services.', 'Lihat komposisi mood, alasannya, dan layanan kesehatan jiwa terdekat.')}
              </p>
            </div>
          )}
        </Card>

        <Card padding="lg">
          <RankList
            icon={filter === 'all' ? TrendingUp : ArrowUpRight}
            title={
              filter === 'all'
                ? t('Lightest right now', 'Paling ringan saat ini')
                : t(`Where “${moodByValue[filter].label.en}” is most common`, `Paling banyak “${moodByValue[filter].label.id}”`)
            }
            items={top}
            value={(s) => (filter === 'all' ? String(s.index) : pct(s.share))}
            tone={(s) => (filter === 'all' ? toneOf(s) : moodByValue[filter].color)}
            onPick={setSelectedId}
          />
          <div className="my-4 h-px bg-line" />
          <RankList
            icon={filter === 'all' ? TrendingDown : ArrowDownRight}
            title={
              filter === 'all'
                ? t('Could use more support', 'Butuh lebih banyak dukungan')
                : t(`Where it is least common`, `Paling sedikit`)
            }
            items={bottom}
            value={(s) => (filter === 'all' ? String(s.index) : pct(s.share))}
            tone={(s) => (filter === 'all' ? toneOf(s) : moodByValue[filter].color)}
            onPick={setSelectedId}
          />
        </Card>

        <Card padding="lg" tone="cream" className="mesh-warm">
          <h3 className="text-[15px] font-semibold text-brown-dark">{t('Add your feeling to the map', 'Tambahkan perasaanmu ke peta')}</h3>
          <p className="mt-1 text-sm text-ink-secondary">
            {t('Anonymous: only your city and mood are counted, never your name.', 'Anonim: hanya kota dan mood-mu yang dihitung, bukan namamu.')}
          </p>
          <label className="mt-4 block text-xs font-medium text-ink-secondary">
            {t('Your city', 'Kotamu')}
            <span className="relative mt-1.5 block">
            <select
              value={shareCity}
              onChange={(e) => setShareCity(e.target.value)}
              className="h-11 w-full appearance-none rounded-2xl border border-line bg-surface pl-4 pr-11 text-sm text-ink focus:border-apricot focus:outline-none"
            >
              {[...cities]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.province}
                  </option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" aria-hidden="true" />
            </span>
          </label>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {moodScale.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={shareMood === m.value}
                onClick={() => setShareMood(m.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition',
                  shareMood === m.value ? 'border-transparent text-white' : 'border-line bg-surface text-ink-secondary',
                )}
                style={shareMood === m.value ? { background: m.color } : undefined}
              >
                <span className="h-2 w-2 rounded-full ring-1 ring-white/70" style={{ background: m.color }} aria-hidden="true" />
                {t(m.short)}
              </button>
            ))}
          </div>
          <Button
            className="mt-4"
            fullWidth
            disabled={!shareMood}
            onClick={() => {
              if (!shareMood) return
              const next = { cityId: shareCity, mood: shareMood, at: Date.now() }
              setMine(next)
              writeStorage(MINE_KEY, next)
              setSelectedId(shareCity)
              setShareMood(null)
              toast(t('Added to the MoodMap', 'Ditambahkan ke MoodMap'), {
                tone: 'success',
                description: t('Thank you. You just helped someone feel less alone.', 'Terima kasih. Kamu baru saja membantu orang lain merasa tidak sendirian.'),
              })
            }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {mine ? t('Update my pin', 'Perbarui pin-ku') : t('Share anonymously', 'Bagikan secara anonim')}
          </Button>
          {mine && mineCity ? (
            <p className="mt-3 text-center text-xs text-ink-muted">
              {t('Your pin', 'Pin-mu')}: {mineCity.name} · {t(moodByValue[mine.mood].label)}
            </p>
          ) : null}
        </Card>
      </div>

      {/* Changes with reasons */}
      {range !== '30d' ? (
        <Card padding="lg" className="mt-5">
          <h3 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('What changed, and why', 'Apa yang berubah, dan mengapa')}</h3>
          <p className="text-sm text-ink-secondary">
            {t(`Wellbeing index ${rangeLabel} compared with each city’s 30-day picture.`, `Indeks kesejahteraan ${rangeLabel} dibandingkan gambaran 30 hari tiap kota.`)}
          </p>
          <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {changes.map((c) => (
              <li key={c.city.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(c.city.id)}
                  className="flex h-full w-full items-start gap-3 rounded-2xl border border-line p-3.5 text-left transition hover:border-apricot-300 hover:bg-muted/50"
                >
                  <Delta value={c.delta!} show boxed />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-brown-dark">{c.city.name}</span>
                    <span className="block text-xs leading-relaxed text-ink-secondary">{t(c.city.week.reason)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Method */}
      <Card id="method" padding="none" className="mt-5 scroll-mt-24 overflow-hidden">
        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Why this map exists */}
          <div className="relative flex flex-col bg-gradient-to-br from-cream via-cream-tint to-surface p-6 sm:flex-row sm:items-end sm:gap-6 sm:p-8 lg:flex-col lg:items-stretch lg:gap-0">
            <div className="min-w-0 flex-1 lg:flex-none">
            <p className="font-serif text-6xl leading-none text-apricot-700 sm:text-7xl">
              1<span className="text-3xl text-apricot-400 sm:text-4xl"> {t('in', 'dari')} </span>3
            </p>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-brown-dark">
              {t(
                'Indonesian teenagers had a mental health problem in the past year. Most never got help.',
                'remaja Indonesia mengalami masalah kesehatan jiwa dalam setahun terakhir. Sebagian besar tidak pernah mendapat bantuan.',
              )}
            </p>
            <p className="mt-1 text-xs text-ink-muted">I-NAMHS 2022</p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-secondary">
              {t(
                'This map is here so no one feels like the only one. The numbers are simulated for now, built with the rules on the right, until enough people choose to share their check-ins.',
                'Peta ini ada supaya tidak ada yang merasa sendirian. Angkanya masih simulasi, disusun dengan aturan di sebelah kanan, sampai cukup banyak orang memilih membagikan check-in mereka.',
              )}
            </p>
            </div>
            {/* Tablet: the panel is full width, so the bear gets the room beside the text. */}
            <div className="mt-auto flex justify-end pt-6 sm:hidden lg:flex">
              <LumifyBear pose="reading" scale={0.42} />
            </div>
            <div className="hidden shrink-0 sm:block lg:hidden">
              <LumifyBear pose="reading" scale={0.85} />
            </div>
          </div>

          {/* How the numbers are made */}
          <div className="p-6 sm:p-8">
            <h3 className="font-serif text-2xl text-brown-dark">{t('Where the numbers come from', 'Dari mana angkanya')}</h3>
            <dl className="mt-4 divide-y divide-line/70">
              <Method
                n="1"
                title={t('How many people checked in', 'Berapa banyak yang check-in')}
                text={t('Each city has its own daily average. Pick 7 days and you see a week of it; 30 days, a month.', 'Tiap kota punya rata-rata hariannya sendiri. Pilih 7 hari untuk melihat seminggu; 30 hari untuk sebulan.')}
              />
              <Method
                n="2"
                title={t('How a city usually feels', 'Suasana biasa sebuah kota')}
                text={t('A mix of the five moods over a month, shaped by everyday things like long commutes, campus life or a close community.', 'Campuran lima mood selama sebulan, dibentuk oleh hal sehari-hari seperti perjalanan jauh, kehidupan kampus, atau komunitas yang dekat.')}
              />
              <Method
                n="3"
                title={t('What is different this week', 'Apa yang beda minggu ini')}
                text={t('Final exams or a holiday can tip the mix. "Today" leans on it a little more, because it is happening right now.', 'UAS atau hari libur bisa menggeser campurannya. "Hari ini" lebih terpengaruh, karena sedang terjadi sekarang.')}
              />
              <Method
                n="4"
                title={t('Keeping everyone anonymous', 'Menjaga semua tetap anonim')}
                text={t(
                  `A city only shows up once at least ${K_ANON} people have checked in there. Very small counts appear as "< ${MIN_CELL}", so no one can be picked out.`,
                  `Sebuah kota baru muncul kalau sudah ada minimal ${K_ANON} orang yang check-in di sana. Jumlah yang sangat kecil tampil sebagai "< ${MIN_CELL}", supaya tidak ada yang bisa dikenali.`,
                )}
              />
            </dl>
            <p className="mt-4 text-xs text-ink-muted">
              {t('For the curious: mood index = (average mood − 1) ÷ 4 × 100.', 'Untuk yang penasaran: indeks mood = (rata-rata mood − 1) ÷ 4 × 100.')}
            </p>
          </div>
        </div>
      </Card>
    </>
  )
}

function Method({ n, title, text }: { n: string; title: string; text: string }) {
  return (
    <div className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <span className="w-6 shrink-0 font-serif text-2xl leading-7 text-apricot-400">{n}</span>
      <div className="min-w-0">
        <dt className="text-[15px] font-semibold text-brown-dark">{title}</dt>
        <dd className="mt-1 text-sm leading-relaxed text-ink-secondary">{text}</dd>
      </div>
    </div>
  )
}

function Delta({ value, show, unit = '', invert, dark, boxed }: { value: number; show: boolean; unit?: string; invert?: boolean; dark?: boolean; boxed?: boolean }) {
  if (!show) return <span className={cn('text-xs', dark ? 'text-cream/50' : 'text-ink-muted')}>—</span>
  const good = invert ? value < 0 : value > 0
  const Icon = value === 0 ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-0.5 font-semibold tabular',
        boxed ? 'rounded-xl px-2 py-1 text-sm' : 'text-sm',
        value === 0
          ? dark
            ? 'text-cream/70'
            : 'text-ink-muted'
          : good
            ? dark
              ? 'text-[#B9D3A8]'
              : boxed
                ? 'bg-sage-soft text-sage-deep'
                : 'text-sage-deep'
            : dark
              ? 'text-[#E9C99C]'
              : boxed
                ? 'bg-terracotta-soft text-terracotta-dark'
                : 'text-terracotta',
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {value > 0 ? '+' : ''}
      {value}
      {unit}
    </span>
  )
}

function FilterRow({ active, onClick, color, label, value }: { active: boolean; onClick: () => void; color: string; label: string; value: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition',
        active ? 'border-brown-dark bg-surface font-semibold text-brown-dark shadow-card' : 'border-transparent text-ink-secondary hover:bg-muted',
      )}
    >
      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
      <span className="flex-1">{label}</span>
      <span className="text-xs text-ink-muted tabular">{value}</span>
    </button>
  )
}

function DistributionBar({ dist, className }: { dist: Distribution; className?: string }) {
  const total = Math.max(1, totalOf(dist))
  return (
    <div className={cn('flex h-3 overflow-hidden rounded-full', className)} role="img" aria-label="distribution">
      {[...moodScale].reverse().map((m) => (
        <span key={m.value} style={{ width: `${(dist[m.value] / total) * 100}%`, background: m.color }} />
      ))}
    </div>
  )
}

function RankList({
  icon: Icon,
  title,
  items,
  value,
  tone,
  onPick,
}: {
  icon: LucideIcon
  title: string
  items: CityStat[]
  value: (s: CityStat) => string
  tone: (s: CityStat) => string
  onPick: (id: string) => void
}) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
        <Icon className="h-4 w-4 text-apricot-700" aria-hidden="true" />
        {title}
      </h3>
      <ol className="mt-3 space-y-1">
        {items.map((s, i) => (
          <li key={s.city.id}>
            <button type="button" onClick={() => onPick(s.city.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition hover:bg-muted">
              <span className="w-4 text-xs text-ink-muted tabular">{i + 1}</span>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: tone(s) }} aria-hidden="true" />
              <span className="flex-1 truncate text-brown-dark">{s.city.name}</span>
              <span className="text-xs font-semibold text-brown-dark tabular">{value(s)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
