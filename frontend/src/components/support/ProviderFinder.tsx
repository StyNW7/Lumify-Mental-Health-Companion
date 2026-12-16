import { Suspense, lazy, useMemo, useRef, useState } from 'react'
import { Check, Clock, Crosshair, ExternalLink, Globe, Loader2, MapPin, Navigation, Phone, RefreshCw, SearchX, Sparkles, WifiOff } from 'lucide-react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { useLang } from '../../i18n'
import { cn } from '../../lib/cn'
import { readStorage, writeStorage } from '../../lib/storage'
import { cities } from '../../content/moodmap'
import { curatedNear, directionsUrl, kindColor, kindLabel, merge, rank, searchOsm } from '../../lib/providers'
import type { Need, Provider, ProviderKind, Ranked } from '../../lib/providers'

const ProviderMap = lazy(() => import('./ProviderMap').then((m) => ({ default: m.ProviderMap })))

const ORIGIN_KEY = 'lumify.support.origin'
const radii = [5, 10, 25, 50] as const
const kinds: ProviderKind[] = ['psychology', 'psychiatry', 'puskesmas', 'hospital', 'clinic']

interface Origin {
  lat: number
  lng: number
  label: string
  /** 'gps' or a MoodMap city id */
  from: string
}

type Status = 'idle' | 'locating' | 'loading' | 'done' | 'offline'

export function ProviderFinder({
  need,
  needTitle,
  needText,
  chosen,
  onChoose,
}: {
  need: Need
  needTitle: string
  needText: string
  chosen: Provider | null
  onChoose: (p: Provider | null) => void
}) {
  const { t } = useLang()
  const [origin, setOrigin] = useState<Origin | null>(() => readStorage<Origin | null>(ORIGIN_KEY, null))
  const [radius, setRadius] = useState<number>(10)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [raw, setRaw] = useState<Provider[]>([])
  const [live, setLive] = useState(0)
  const [filter, setFilter] = useState<ProviderKind | 'all'>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [more, setMore] = useState(false)
  const abort = useRef<AbortController | null>(null)

  async function search(o: Origin, r: number) {
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setOrigin(o)
    writeStorage(ORIGIN_KEY, { ...o, lat: Math.round(o.lat * 100) / 100, lng: Math.round(o.lng * 100) / 100 })
    setStatus('loading')
    setError('')
    setSelectedId(null)
    setMore(false)
    const curated = curatedNear(o.lat, o.lng, r)
    try {
      const osm = await searchOsm(o.lat, o.lng, r, ctrl.signal)
      if (ctrl.signal.aborted) return
      setRaw(merge(osm, curated))
      setLive(osm.length)
      setStatus('done')
    } catch {
      if (ctrl.signal.aborted) return
      setRaw(curated)
      setLive(0)
      setStatus('offline')
    }
  }

  function locate() {
    if (!('geolocation' in navigator)) {
      setError(t('This browser cannot share a location. Pick your city instead.', 'Browser ini tidak bisa membagikan lokasi. Pilih kotamu saja.'))
      return
    }
    setStatus('locating')
    setError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => void search({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: t('Your current location', 'Lokasimu saat ini'), from: 'gps' }, radius),
      () => {
        setStatus(raw.length ? 'done' : 'idle')
        setError(t('Location permission was not given. Pick your city below instead.', 'Izin lokasi tidak diberikan. Pilih kotamu di bawah.'))
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    )
  }

  const pickCity = (id: string) => {
    const c = cities.find((x) => x.id === id)
    if (c) void search({ lat: c.lat, lng: c.lng, label: `${c.name}, ${c.province}`, from: c.id }, radius)
  }

  const ranked = useMemo(() => rank(raw, need), [raw, need])
  const counts = useMemo(() => Object.fromEntries(kinds.map((k) => [k, ranked.filter((r) => r.kind === k).length])) as Record<ProviderKind, number>, [ranked])
  const shown = ranked.filter((r) => filter === 'all' || r.kind === filter)
  const top = shown.slice(0, 3)
  const rest = shown.slice(3, more ? 40 : 9)
  const selected = shown.find((r) => r.id === selectedId) ?? null
  const busy = status === 'loading' || status === 'locating'

  return (
    <Card padding="lg" id="finder" className="scroll-mt-24">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow">{t('Step 2', 'Langkah 2')}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-headline text-brown-dark">{t('Find a professional near you', 'Temukan tenaga profesional terdekat')}</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
            {t(
              'Lumify searches OpenStreetMap live for psychologists, psychiatrists, Puskesmas and hospitals around you, then ranks them for what you need right now.',
              'Lumify mencari langsung di OpenStreetMap: psikolog, psikiater, Puskesmas, dan rumah sakit di sekitarmu, lalu mengurutkannya sesuai kebutuhanmu saat ini.',
            )}
          </p>
        </div>
        <div className="max-w-sm rounded-2xl bg-apricot-50 px-4 py-3 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-apricot-900">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {needTitle}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-apricot-900/80">{needText}</p>
        </div>
      </div>

      {/* Location controls */}
      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-muted/40 p-4 lg:flex-row lg:items-center">
        <Button onClick={locate} loading={status === 'locating'} disabled={busy} className="shrink-0">
          <Crosshair className="h-4 w-4" aria-hidden="true" />
          {t('Use my location', 'Gunakan lokasiku')}
        </Button>
        <span className="text-center text-xs text-ink-muted lg:px-1">{t('or', 'atau')}</span>
        <select
          value={origin && origin.from !== 'gps' ? origin.from : ''}
          onChange={(e) => pickCity(e.target.value)}
          disabled={busy}
          className="h-11 min-w-0 flex-1 rounded-2xl border border-line bg-surface px-3 text-sm text-ink focus:border-apricot focus:outline-none"
          aria-label={t('Choose a city', 'Pilih kota')}
        >
          <option value="">{t('Choose your city…', 'Pilih kotamu…')}</option>
          {[...cities]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.province}
              </option>
            ))}
        </select>
        <div className="flex items-center gap-1 rounded-2xl border border-line bg-surface p-1" role="radiogroup" aria-label={t('Search radius', 'Radius pencarian')}>
          {radii.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={radius === r}
              disabled={busy}
              onClick={() => {
                setRadius(r)
                if (origin) void search(origin, r)
              }}
              className={cn('rounded-xl px-3 py-1.5 text-xs font-semibold transition', radius === r ? 'bg-brown-dark text-cream' : 'text-ink-secondary hover:bg-muted')}
            >
              {r} km
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[11.5px] text-ink-muted">
        {t(
          'Only a rounded location (about 1 km) is sent to OpenStreetMap to search. Lumify does not store it.',
          'Hanya lokasi yang dibulatkan (sekitar 1 km) yang dikirim ke OpenStreetMap untuk pencarian. Lumify tidak menyimpannya.',
        )}
      </p>
      {error ? (
        <p role="alert" className="mt-3 rounded-2xl bg-amber-soft px-4 py-2.5 text-sm text-amber-deep">
          {error}
        </p>
      ) : null}

      {status === 'idle' && !origin ? (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-line-strong/70 bg-muted/30 px-6 py-12 text-center">
          <MapPin className="h-8 w-8 text-apricot" aria-hidden="true" />
          <p className="mt-3 font-semibold text-brown-dark">{t('Where should we look?', 'Di mana kami harus mencari?')}</p>
          <p className="mt-1 max-w-md text-sm text-ink-secondary">
            {t('Share your location or choose a city. You will get ranked recommendations with directions and phone numbers.', 'Bagikan lokasi atau pilih kota. Kamu akan mendapat rekomendasi berurutan lengkap dengan rute dan nomor telepon.')}
          </p>
        </div>
      ) : status === 'idle' && origin ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line-strong/70 bg-muted/30 px-6 py-10 text-center">
          <p className="text-sm text-ink-secondary">
            {t('Last searched around', 'Terakhir dicari di sekitar')} <b className="text-brown-dark">{origin.label}</b>
          </p>
          <Button variant="secondary" onClick={() => void search(origin, radius)}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('Search again', 'Cari lagi')}
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-secondary">
              {busy ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-apricot" aria-hidden="true" />
                  {t('Searching nearby providers…', 'Mencari layanan terdekat…')}
                </span>
              ) : (
                <>
                  <b className="text-brown-dark">{ranked.length}</b> {t('places around', 'tempat di sekitar')} <b className="text-brown-dark">{origin?.label}</b>
                  {status === 'done' ? (
                    <span className="text-ink-muted"> · {t(`${live} live from OpenStreetMap`, `${live} langsung dari OpenStreetMap`)}</span>
                  ) : null}
                </>
              )}
            </p>
            <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto">
              <KindChip active={filter === 'all'} onClick={() => setFilter('all')} label={t('All', 'Semua')} count={ranked.length} />
              {kinds
                .filter((k) => counts[k])
                .map((k) => (
                  <KindChip key={k} active={filter === k} onClick={() => setFilter(k)} label={t(kindLabel[k])} count={counts[k]} color={kindColor[k]} />
                ))}
            </div>
          </div>

          {status === 'offline' ? (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-soft px-4 py-3 text-sm text-amber-deep">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t(
                'The live OpenStreetMap search is not reachable right now, so only Lumify’s reviewed mental hospitals are shown. Try again in a moment.',
                'Pencarian langsung OpenStreetMap sedang tidak bisa dijangkau, jadi hanya RS jiwa yang ditinjau Lumify yang ditampilkan. Coba lagi sebentar lagi.',
              )}
            </p>
          ) : null}

          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              {busy ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="skeleton h-28 rounded-2xl" />
                  ))}
                </div>
              ) : shown.length ? (
                <>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Recommended for you', 'Rekomendasi untukmu')}</p>
                  <ol className="space-y-3">
                    {top.map((r, i) => (
                      <ProviderCard key={r.id} p={r} rank={i + 1} active={selectedId === r.id} chosen={chosen?.id === r.id} onSelect={() => setSelectedId(r.id)} onChoose={onChoose} />
                    ))}
                  </ol>
                  {rest.length ? (
                    <>
                      <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Other options', 'Pilihan lain')}</p>
                      <ol className="space-y-2">
                        {rest.map((r) => (
                          <ProviderCard key={r.id} p={r} compact active={selectedId === r.id} chosen={chosen?.id === r.id} onSelect={() => setSelectedId(r.id)} onChoose={onChoose} />
                        ))}
                      </ol>
                      {shown.length > 9 ? (
                        <button type="button" onClick={() => setMore((m) => !m)} className="mt-3 text-xs font-semibold text-apricot-700 underline underline-offset-4">
                          {more ? t('Show fewer', 'Tampilkan lebih sedikit') : t(`Show all ${shown.length}`, `Tampilkan semua ${shown.length}`)}
                        </button>
                      ) : null}
                    </>
                  ) : null}
                </>
              ) : (
                <div className="flex flex-col items-center rounded-3xl bg-muted/40 px-6 py-12 text-center">
                  <SearchX className="h-8 w-8 text-ink-muted" aria-hidden="true" />
                  <p className="mt-3 font-semibold text-brown-dark">{t('Nothing of this type nearby', 'Tidak ada jenis ini di dekatmu')}</p>
                  <p className="mt-1 text-sm text-ink-secondary">{t('Try a larger radius or another type. Online and hotline services are listed below.', 'Coba radius lebih besar atau jenis lain. Layanan daring dan hotline ada di bawah.')}</p>
                </div>
              )}
            </div>
            <div className="h-[420px] overflow-hidden rounded-3xl border border-line lg:sticky lg:top-24 lg:h-[600px]">
              {origin ? (
                <Suspense fallback={<div className="skeleton h-full w-full rounded-none" />}>
                  <ProviderMap center={[origin.lat, origin.lng]} radiusKm={radius} results={busy ? [] : shown} selected={selected} onSelect={setSelectedId} />
                </Suspense>
              ) : null}
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
            {t(
              'Place data © OpenStreetMap contributors, via the Overpass API. It can be incomplete or out of date: call before you visit. Ranking = fit with your need − distance + details that make the first call easier.',
              'Data tempat © kontributor OpenStreetMap, melalui Overpass API. Bisa belum lengkap atau kedaluwarsa: telepon dulu sebelum datang. Urutan = kecocokan dengan kebutuhanmu − jarak + detail yang memudahkan kontak pertama.',
            )}
          </p>
        </>
      )}
    </Card>
  )
}

function KindChip({ active, onClick, label, count, color }: { active: boolean; onClick: () => void; label: string; count: number; color?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition',
        active ? 'border-brown-dark bg-brown-dark text-cream' : 'border-line bg-surface text-ink-secondary hover:border-line-strong',
      )}
    >
      {color ? <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden="true" /> : null}
      {label}
      <span className="tabular opacity-70">{count}</span>
    </button>
  )
}

function ProviderCard({
  p,
  rank,
  compact,
  active,
  chosen,
  onSelect,
  onChoose,
}: {
  p: Ranked
  rank?: number
  compact?: boolean
  active: boolean
  chosen: boolean
  onSelect: () => void
  onChoose: (p: Provider | null) => void
}) {
  const { t } = useLang()
  return (
    <li
      className={cn(
        'rounded-2xl border bg-surface transition',
        compact ? 'p-3' : 'p-4',
        active ? 'border-apricot shadow-card ring-2 ring-apricot/15' : chosen ? 'border-sage' : 'border-line hover:border-line-strong',
      )}
    >
      <button type="button" onClick={onSelect} className="flex w-full items-start gap-3 text-left">
        {rank ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brown-dark text-sm font-bold text-cream">{rank}</span>
        ) : (
          <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: kindColor[p.kind] }} aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className={cn('font-semibold text-brown-dark', compact ? 'text-sm' : 'text-[15px]')}>{p.name}</span>
            {p.source === 'lumify' ? (
              <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[10px] font-semibold text-sage-deep">{t('Reviewed', 'Ditinjau')}</span>
            ) : null}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-secondary">
            {rank ? (
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ background: kindColor[p.kind] }} aria-hidden="true" />
                {t(kindLabel[p.kind])}
              </span>
            ) : (
              <span>{t(kindLabel[p.kind])}</span>
            )}
            <span className="tabular">
              · {p.source === 'lumify' ? '±' : ''}
              {p.km.toFixed(1)} km
            </span>
          </span>
          {!compact && p.address ? <span className="mt-1 block truncate text-xs text-ink-muted">{p.address}</span> : null}
          {!compact && p.hours ? (
            <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span className="truncate">{p.hours}</span>
            </span>
          ) : null}
        </span>
      </button>
      {!compact && p.reasons.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5 pl-11">
          {p.reasons.slice(0, 4).map((r) => (
            <li key={r.en} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-ink-secondary">
              <Check className="h-3 w-3 text-sage-deep" aria-hidden="true" />
              {t(r)}
            </li>
          ))}
        </ul>
      ) : null}
      <div className={cn('flex flex-wrap items-center gap-1.5', compact ? 'mt-2 pl-5' : 'mt-3 pl-11')}>
        <a
          href={directionsUrl(p)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brown-dark px-2.5 py-1.5 text-xs font-semibold text-cream transition hover:brightness-110"
        >
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Directions', 'Rute')}
        </a>
        {p.phone ? (
          <a href={`tel:${p.phone.split(/[;,]/)[0].trim()}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-2.5 py-1.5 text-xs font-semibold text-brown-dark transition hover:border-apricot-300">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {p.phone.split(/[;,]/)[0].trim()}
          </a>
        ) : null}
        {p.website ? (
          <a
            href={/^https?:/i.test(p.website) ? p.website : `https://${p.website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line px-2.5 py-1.5 text-xs font-semibold text-brown-dark transition hover:border-apricot-300"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Website', 'Situs')}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        ) : null}
        <button
          type="button"
          aria-pressed={chosen}
          onClick={() => onChoose(chosen ? null : p)}
          className={cn(
            'ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition',
            chosen ? 'bg-sage-soft text-sage-deep' : 'text-apricot-700 hover:bg-apricot-50',
          )}
        >
          {chosen ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          {chosen ? t('On my report', 'Di laporanku') : t('Add to my report', 'Tambah ke laporan')}
        </button>
      </div>
    </li>
  )
}
