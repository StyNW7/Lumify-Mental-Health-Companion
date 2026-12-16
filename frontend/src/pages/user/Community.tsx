import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookHeart,
  Brain,
  Clock3,
  CloudMoon,
  Cross,
  HandHeart,
  Heart,
  Info,
  LifeBuoy,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UsersRound,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Controls'
import { useToast } from '../../context/ToastContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { moodByValue, moodGradient, moodScale } from '../../lib/mood'
import type { MoodLevel } from '../../lib/mood'
import { readStorage, writeStorage } from '../../lib/storage'
import { cities, distributionFor, indexOf, scoreOf, services, totalOf } from '../../content/moodmap'
import type { Distribution, Range } from '../../content/moodmap'
import type { CityStat } from '../../components/community/MoodMap'

const MoodMap = lazy(() => import('../../components/community/MoodMap').then((m) => ({ default: m.MoodMap })))

const MINE_KEY = 'lumify.moodmap.mine'
const POSTS_KEY = 'lumify.community.posts'
const REACT_KEY = 'lumify.community.reactions'

/* ---------- Peer support rooms ---------- */

type RoomKey = 'burnout' | 'night' | 'lonely' | 'digital' | 'mindful' | 'wins'

const rooms: { key: RoomKey; icon: LucideIcon; name: Text }[] = [
  { key: 'burnout', icon: Brain, name: { en: 'Study & work burnout', id: 'Burnout kuliah & kerja' } },
  { key: 'night', icon: CloudMoon, name: { en: 'Late-night anxiety', id: 'Cemas di malam hari' } },
  { key: 'lonely', icon: UsersRound, name: { en: 'Loneliness', id: 'Kesepian' } },
  { key: 'digital', icon: Clock3, name: { en: 'Digital overload', id: 'Kelelahan digital' } },
  { key: 'mindful', icon: Wind, name: { en: 'Calm techniques', id: 'Teknik menenangkan' } },
  { key: 'wins', icon: BookHeart, name: { en: 'Small wins', id: 'Kemenangan kecil' } },
]

interface Post {
  id: string
  room: RoomKey
  alias: string
  text: Text | string
  hoursAgo?: number
  createdAt?: number
  reactions: { same: number; hug: number; cheer: number }
  mine?: boolean
}

const examplePosts: Post[] = [
  {
    id: 'p1',
    room: 'burnout',
    alias: 'Beruang Senja #214',
    text: {
      en: 'Thesis revisions for the third time this month. I tried 25-minute focus blocks today and actually finished one section. Small, but it felt good.',
      id: 'Revisi skripsi ketiga kalinya bulan ini. Hari ini aku coba blok fokus 25 menit dan beneran selesai satu subbab. Kecil, tapi rasanya lega.',
    },
    hoursAgo: 2,
    reactions: { same: 24, hug: 11, cheer: 38 },
  },
  {
    id: 'p2',
    room: 'night',
    alias: 'Awan Tenang #907',
    text: {
      en: 'It is 2 AM and my mind won’t stop replaying a conversation from today. Anyone else? What helps you fall asleep?',
      id: 'Udah jam 2 pagi dan pikiranku terus mengulang obrolan tadi siang. Ada yang sama? Apa yang bikin kalian bisa tidur?',
    },
    hoursAgo: 5,
    reactions: { same: 41, hug: 29, cheer: 6 },
  },
  {
    id: 'p3',
    room: 'digital',
    alias: 'Daun Pagi #331',
    text: {
      en: 'Day 5 of moving Instagram off my home screen. I check my phone way less at night now.',
      id: 'Hari ke-5 memindahkan Instagram dari layar utama. Sekarang aku jauh lebih jarang cek HP malam-malam.',
    },
    hoursAgo: 9,
    reactions: { same: 12, hug: 4, cheer: 27 },
  },
  {
    id: 'p4',
    room: 'lonely',
    alias: 'Bintang Kecil #58',
    text: {
      en: 'First year living away from home. Campus is crowded but I still feel alone most evenings.',
      id: 'Tahun pertama merantau. Kampus ramai, tapi tiap malam aku tetap merasa sendirian.',
    },
    hoursAgo: 14,
    reactions: { same: 36, hug: 44, cheer: 9 },
  },
  {
    id: 'p5',
    room: 'mindful',
    alias: 'Ombak Pelan #640',
    text: {
      en: 'The 5-4-3-2-1 grounding exercise got me through a panic moment on the KRL today. Sharing in case it helps someone.',
      id: 'Latihan grounding 5-4-3-2-1 bantu aku melewati momen panik di KRL tadi. Berbagi, siapa tahu membantu.',
    },
    hoursAgo: 20,
    reactions: { same: 8, hug: 15, cheer: 31 },
  },
  {
    id: 'p6',
    room: 'wins',
    alias: 'Kopi Hangat #122',
    text: {
      en: 'Told my older sister I have been struggling. She just listened. I did not expect that to feel so light.',
      id: 'Aku cerita ke kakak kalau aku lagi berat. Dia cuma mendengarkan. Nggak nyangka rasanya bisa seringan itu.',
    },
    hoursAgo: 30,
    reactions: { same: 17, hug: 52, cheer: 46 },
  },
]

const crisisPattern = /(bunuh diri|ingin mati|pengen mati|mau mati|mati aja|akhiri hidup|menyakiti diri|self.?harm|suicid|kill myself|end my life|want to die)/i

const aliasWords = ['Beruang', 'Awan', 'Daun', 'Bintang', 'Ombak', 'Kopi', 'Pelangi', 'Embun']
const aliasTones = ['Senja', 'Tenang', 'Pagi', 'Kecil', 'Pelan', 'Hangat', 'Lembut', 'Biru']
function newAlias() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
  return `${pick(aliasWords)} ${pick(aliasTones)} #${Math.floor(100 + Math.random() * 900)}`
}

/* ---------- Page ---------- */

export default function CommunityPage() {
  const { t, locale } = useLang()
  const { toast } = useToast()
  const [range, setRange] = useState<Range>('7d')
  const [filter, setFilter] = useState<MoodLevel | 'all'>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showServices, setShowServices] = useState(true)
  const [mine, setMine] = useState<{ cityId: string; mood: MoodLevel; at: number } | null>(() => readStorage(MINE_KEY, null))
  const [shareCity, setShareCity] = useState(mine?.cityId ?? 'jakarta')
  const [shareMood, setShareMood] = useState<MoodLevel | null>(null)

  const stats: CityStat[] = useMemo(() => {
    return cities.map((city) => {
      const dist: Distribution = { ...distributionFor(city, range) }
      if (mine && mine.cityId === city.id) dist[mine.mood] += 1
      return { city, dist, total: totalOf(dist), score: scoreOf(dist), index: indexOf(dist) }
    })
  }, [range, mine])

  const national = useMemo(() => {
    const d: Distribution = { very_good: 0, good: 0, neutral: 0, low: 0, very_low: 0 }
    for (const s of stats) for (const m of moodScale) d[m.value] += s.dist[m.value]
    return { dist: d, total: totalOf(d), index: indexOf(d) }
  }, [stats])

  const selected = stats.find((s) => s.city.id === selectedId) ?? null
  const lo = Math.min(...stats.map((s) => s.index))
  const hi = Math.max(...stats.map((s) => s.index))
  const toneOf = (s: CityStat) => moodGradient(hi === lo ? 0.5 : (s.index - lo) / (hi - lo))
  const ranked = [...stats].filter((s) => s.total > 20).sort((a, b) => b.index - a.index)
  const brightest = ranked.slice(0, 4)
  const heaviest = [...ranked].reverse().slice(0, 4)
  const provinces = new Set(cities.map((c) => c.province)).size
  const mineCity = mine ? cities.find((c) => c.id === mine.cityId) ?? null : null

  const nearestServices = (lat: number, lng: number) =>
    [...services]
      .map((h) => ({ ...h, km: Math.round(Math.hypot((h.lat - lat) * 111, (h.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180))) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3)

  return (
    <>
      <PageHeader
        title={t('You are not the only one.', 'Kamu tidak sendirian.')}
        description={t(
          'See how people across Indonesia are feeling, anonymously, and share stories with others who understand.',
          'Lihat perasaan orang-orang di seluruh Indonesia secara anonim, dan berbagi cerita dengan mereka yang memahami.',
        )}
      />

      {/* MoodMap banner */}
      <Card padding="none" className="relative mb-5 overflow-hidden border-0 bg-gradient-to-r from-apricot-600 via-apricot to-[#8E7FB0] text-white">
        <span className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10" aria-hidden="true" />
        <span className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-white/85">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              MoodMap Indonesia
            </p>
            <h2 className="mt-1 text-[28px] font-semibold leading-tight tracking-headline sm:text-[32px]">
              {t('The emotional weather of Indonesia', 'Cuaca emosi Indonesia')}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">
              {t(
                'Anonymous check-ins grouped by city. Nobody can be identified, and areas with too few check-ins are never shown.',
                'Check-in anonim yang dikelompokkan per kota. Tidak ada yang bisa dikenali, dan wilayah dengan check-in terlalu sedikit tidak ditampilkan.',
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              `${cities.length} ${t('cities', 'kota')}`,
              `${provinces} ${t('provinces', 'provinsi')}`,
              `${national.total.toLocaleString(locale)} ${t('check-ins', 'check-in')}`,
            ].map((chip) => (
              <span key={chip} className="rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[290px_1fr]">
        {/* Controls */}
        <div className="space-y-5 lg:order-1">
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
              <FilterRow active={filter === 'all'} onClick={() => setFilter('all')} color="linear-gradient(90deg,#6F9A6B,#E2BE6E,#B5654F)" label={t('All moods', 'Semua mood')} pct={100} />
              {moodScale.map((m) => (
                <FilterRow
                  key={m.value}
                  active={filter === m.value}
                  onClick={() => setFilter(m.value)}
                  color={m.color}
                  label={t(m.label)}
                  pct={Math.round((national.dist[m.value] / Math.max(1, national.total)) * 100)}
                />
              ))}
            </div>
            <label className="mt-5 flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-muted px-3.5 py-2.5 text-sm text-brown-dark">
              <span className="flex items-center gap-2">
                <Cross className="h-4 w-4 text-terracotta" aria-hidden="true" />
                {t('Mental health hospitals', 'RS jiwa')}
              </span>
              <input type="checkbox" className="h-4 w-4 accent-[#B5654F]" checked={showServices} onChange={(e) => setShowServices(e.target.checked)} />
            </label>
          </Card>

          <Card padding="md" className="text-center">
            <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('National wellbeing index', 'Indeks kesejahteraan nasional')}</p>
            <p className="mt-2 font-serif text-[52px] leading-none tabular" style={{ color: moodGradient(national.index / 100) }}>
              {national.index}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">{t('out of 100 · higher is lighter', 'dari 100 · makin tinggi makin ringan')}</p>
            <DistributionBar dist={national.dist} className="mt-4" />
          </Card>
        </div>

        {/* Map */}
        <Card padding="none" className="relative h-[460px] overflow-hidden sm:h-[560px] lg:order-2">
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
          <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-2xl border border-line bg-surface/90 px-3 py-2.5 shadow-soft backdrop-blur">
            <p className="text-[10px] font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Mood legend', 'Legenda mood')}</p>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
              {moodScale.map((m) => (
                <span key={m.value} className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} aria-hidden="true" />
                  {t(m.short)}
                </span>
              ))}
              {showServices ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  <span className="flex h-3 w-3 items-center justify-center rounded-[4px] border border-terracotta text-[9px] font-bold text-terracotta">+</span>
                  {t('Hospital', 'RS jiwa')}
                </span>
              ) : null}
            </div>
          </div>
          <span
            className="absolute right-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-3 py-1.5 text-[11px] font-medium text-ink-secondary shadow-soft backdrop-blur"
            title={t(
              'Prototype: an illustrative, stable-per-day dataset is shown until enough consented check-ins exist for k-anonymous city aggregates.',
              'Prototipe: data ilustrasi (stabil per hari) ditampilkan sampai check-in yang disetujui cukup untuk agregat kota yang k-anonim.',
            )}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Illustrative data', 'Data ilustrasi')}
          </span>
        </Card>
      </div>

      {/* Detail row */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card padding="lg">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">{selected.city.province}</p>
                  <h3 className="mt-0.5 text-xl font-semibold text-brown-dark">{selected.city.name}</h3>
                  <p className="text-xs text-ink-muted">
                    {selected.total.toLocaleString(locale)} {t('anonymous check-ins', 'check-in anonim')}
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
                  const pct = Math.round((selected.dist[m.value] / Math.max(1, selected.total)) * 100)
                  return (
                    <li key={m.value} className="grid grid-cols-[84px_1fr_36px] items-center gap-2 text-xs">
                      <span className="text-ink-secondary">{t(m.label)}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: m.color }} />
                      </span>
                      <span className="text-right font-semibold text-brown-dark tabular">{pct}%</span>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Nearest services', 'Layanan terdekat')}</p>
              <ul className="mt-2 space-y-1.5">
                {nearestServices(selected.city.lat, selected.city.lng).map((h) => (
                  <li key={h.name} className="flex items-center gap-2 text-sm text-brown-dark">
                    <Cross className="h-3.5 w-3.5 shrink-0 text-terracotta" aria-hidden="true" />
                    <span className="flex-1 truncate">{h.name}</span>
                    <span className="text-xs text-ink-muted tabular">±{h.km} km</span>
                  </li>
                ))}
              </ul>
              <Link to="/app/user/support" className="mt-3 inline-block text-xs font-semibold text-apricot-700 underline underline-offset-4">
                {t('More support options →', 'Pilihan bantuan lainnya →')}
              </Link>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <MapPin className="h-8 w-8 text-apricot" aria-hidden="true" />
              <p className="mt-3 font-semibold text-brown-dark">{t('Pick a city on the map', 'Pilih kota di peta')}</p>
              <p className="mt-1 max-w-xs text-sm text-ink-secondary">
                {t('See its mood mix and the nearest mental health services.', 'Lihat komposisi mood dan layanan kesehatan jiwa terdekat.')}
              </p>
            </div>
          )}
        </Card>

        <Card padding="lg" tone="cream" className="mesh-warm">
          <h3 className="text-[15px] font-semibold text-brown-dark">{t('Add your feeling to the map', 'Tambahkan perasaanmu ke peta')}</h3>
          <p className="mt-1 text-sm text-ink-secondary">
            {t('Anonymous: only your city and mood are counted, never your name.', 'Anonim: hanya kota dan mood-mu yang dihitung, bukan namamu.')}
          </p>
          <label className="mt-4 block text-xs font-medium text-ink-secondary">
            {t('Your city', 'Kotamu')}
            <select
              value={shareCity}
              onChange={(e) => setShareCity(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-2xl border border-line bg-surface px-3 text-sm text-ink focus:border-apricot focus:outline-none"
            >
              {[...cities]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.province}
                  </option>
                ))}
            </select>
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

        <Card padding="lg">
          <RankList
            icon={TrendingUp}
            title={t('Lightest right now', 'Paling ringan saat ini')}
            items={brightest}
            tone={toneOf}
            onPick={setSelectedId}
          />
          <div className="my-4 h-px bg-line" />
          <RankList
            icon={TrendingDown}
            title={t('Could use some support', 'Butuh lebih banyak dukungan')}
            items={heaviest}
            tone={toneOf}
            onPick={setSelectedId}
          />
        </Card>
      </div>

      <PeerStories />
    </>
  )
}

function FilterRow({ active, onClick, color, label, pct }: { active: boolean; onClick: () => void; color: string; label: string; pct: number }) {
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
      <span className="text-xs text-ink-muted tabular">{pct}%</span>
    </button>
  )
}

function DistributionBar({ dist, className }: { dist: Distribution; className?: string }) {
  const total = Math.max(1, totalOf(dist))
  return (
    <div className={cn('flex h-3 overflow-hidden rounded-full', className)} role="img" aria-label="distribution">
      {moodScale.map((m) => (
        <span key={m.value} style={{ width: `${(dist[m.value] / total) * 100}%`, background: m.color }} />
      ))}
    </div>
  )
}

function RankList({ icon: Icon, title, items, tone, onPick }: { icon: LucideIcon; title: string; items: CityStat[]; tone: (s: CityStat) => string; onPick: (id: string) => void }) {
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
              <span className="text-xs font-semibold text-brown-dark tabular">{s.index}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ---------- Peer stories ---------- */

function PeerStories() {
  const { t } = useLang()
  const { toast } = useToast()
  const [room, setRoom] = useState<RoomKey | 'all'>('all')
  const [mine, setMine] = useState<Post[]>(() => readStorage<Post[]>(POSTS_KEY, []))
  const [reacted, setReacted] = useState<Record<string, string[]>>(() => readStorage(REACT_KEY, {}))
  const [text, setText] = useState('')
  const [postRoom, setPostRoom] = useState<RoomKey>('burnout')
  const [crisis, setCrisis] = useState(false)

  const posts = [...mine, ...examplePosts].filter((p) => room === 'all' || p.room === room)

  const react = (id: string, kind: 'same' | 'hug' | 'cheer') => {
    const current = reacted[id] ?? []
    const next = { ...reacted, [id]: current.includes(kind) ? current.filter((k) => k !== kind) : [...current, kind] }
    setReacted(next)
    writeStorage(REACT_KEY, next)
  }

  function submit() {
    const clean = text.trim()
    if (!clean) return
    if (crisisPattern.test(clean)) {
      setCrisis(true)
      return
    }
    const post: Post = {
      id: `mine-${Date.now()}`,
      room: postRoom,
      alias: newAlias(),
      text: clean,
      createdAt: Date.now(),
      reactions: { same: 0, hug: 0, cheer: 0 },
      mine: true,
    }
    const next = [post, ...mine].slice(0, 20)
    setMine(next)
    writeStorage(POSTS_KEY, next)
    setText('')
    toast(t('Shared anonymously', 'Dibagikan secara anonim'), { tone: 'success' })
  }

  const ago = (p: Post) => {
    const hours = p.createdAt ? Math.floor((Date.now() - p.createdAt) / 3600000) : p.hoursAgo ?? 0
    if (hours < 1) return t('just now', 'baru saja')
    if (hours < 24) return t(`${hours}h ago`, `${hours} jam lalu`)
    return t(`${Math.floor(hours / 24)}d ago`, `${Math.floor(hours / 24)} hari lalu`)
  }

  return (
    <section className="mt-10" aria-labelledby="peer">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="peer" className="text-lg font-semibold tracking-headline text-brown-dark">
            {t('Peer support rooms', 'Ruang dukungan sebaya')}
          </h2>
          <p className="text-sm text-ink-secondary">{t('Anonymous stories from people who get it. Be kind.', 'Cerita anonim dari mereka yang memahami. Saling berbaik hati.')}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1.5 text-xs font-medium text-sage-deep">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Anonymous · moderated', 'Anonim · dimoderasi')}
        </span>
      </div>

      <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        <RoomChip active={room === 'all'} onClick={() => setRoom('all')} label={t('All rooms', 'Semua ruang')} />
        {rooms.map((r) => (
          <RoomChip key={r.key} active={room === r.key} onClick={() => setRoom(r.key)} label={t(r.name)} icon={r.icon} />
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <ul className="grid gap-4 md:grid-cols-2">
          {posts.map((p) => {
            const r = rooms.find((x) => x.key === p.room)!
            const mineReacts = reacted[p.id] ?? []
            return (
              <li key={p.id}>
                <Card padding="md" className="flex h-full flex-col">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-apricot-200 to-cream-deep text-xs font-bold text-brown-dark">
                      {p.alias.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-brown-dark">
                        {p.alias} {p.mine ? <span className="font-normal text-ink-muted">· {t('you', 'kamu')}</span> : null}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {t(r.name)} · {ago(p)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink">{typeof p.text === 'string' ? p.text : t(p.text)}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(
                      [
                        ['same', MessageCircle, t('Me too', 'Aku juga')],
                        ['hug', HandHeart, t('Hug', 'Peluk')],
                        ['cheer', Heart, t('You got this', 'Semangat')],
                      ] as const
                    ).map(([kind, Icon, label]) => {
                      const on = mineReacts.includes(kind)
                      return (
                        <button
                          key={kind}
                          type="button"
                          aria-pressed={on}
                          onClick={() => react(p.id, kind)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition',
                            on ? 'border-apricot-300 bg-apricot-50 text-apricot-800' : 'border-line text-ink-secondary hover:border-line-strong',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {label}
                          <span className="tabular">{p.reactions[kind] + (on ? 1 : 0)}</span>
                        </button>
                      )
                    })}
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>

        <aside className="space-y-4">
          <Card padding="lg">
            <h3 className="text-[15px] font-semibold text-brown-dark">{t('Share a story', 'Bagikan cerita')}</h3>
            <p className="mt-1 text-xs text-ink-secondary">{t('You get a random anonymous name each time.', 'Kamu mendapat nama anonim acak setiap kali.')}</p>
            <select
              value={postRoom}
              onChange={(e) => setPostRoom(e.target.value as RoomKey)}
              className="mt-4 h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-apricot focus:outline-none"
              aria-label={t('Room', 'Ruang')}
            >
              {rooms.map((r) => (
                <option key={r.key} value={r.key}>
                  {t(r.name)}
                </option>
              ))}
            </select>
            <textarea
              value={text}
              maxLength={400}
              rows={4}
              onChange={(e) => {
                setText(e.target.value)
                setCrisis(false)
              }}
              placeholder={t('What would you like to share?', 'Apa yang ingin kamu bagikan?')}
              className="mt-3 w-full resize-none rounded-xl border border-line bg-cream-tint/60 p-3 text-sm text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/20"
            />
            <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
              <span>{t('No names, phone numbers or places', 'Tanpa nama, nomor, atau alamat')}</span>
              <span className="tabular">{text.length}/400</span>
            </div>
            {crisis ? (
              <div className="mt-3 rounded-2xl border border-terracotta/30 bg-terracotta-soft p-3.5 text-sm text-terracotta-dark">
                <p className="font-semibold">{t('It sounds like you are going through a lot.', 'Sepertinya kamu sedang melalui banyak hal.')}</p>
                <p className="mt-1 text-xs leading-relaxed">
                  {t('Posts like this go to a real person first. Please reach out now: call 112 or SEJIWA 119 ext. 8.', 'Unggahan seperti ini diteruskan ke orang nyata lebih dulu. Mohon hubungi bantuan sekarang: 112 atau SEJIWA 119 ext. 8.')}
                </p>
                <Link to="/app/user/sos" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2">
                  <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Open SOS help', 'Buka bantuan SOS')}
                </Link>
              </div>
            ) : null}
            <Button className="mt-3" fullWidth disabled={!text.trim()} onClick={submit}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {t('Post anonymously', 'Kirim secara anonim')}
            </Button>
          </Card>
          <Card padding="lg" tone="cream">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
              <ShieldCheck className="h-4 w-4 text-sage-deep" aria-hidden="true" />
              {t('Room rules', 'Aturan ruang')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>• {t('Listen first. No judging, no lecturing.', 'Dengarkan dulu. Tanpa menghakimi, tanpa menggurui.')}</li>
              <li>• {t('Keep it anonymous, yours and others’.', 'Jaga anonimitas, milikmu dan orang lain.')}</li>
              <li>• {t('Serious risk is routed to real people.', 'Risiko serius diteruskan ke orang nyata.')}</li>
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
              {t('Prototype: your posts and reactions stay on this device until moderation goes live.', 'Prototipe: unggahan dan reaksimu tersimpan di perangkat ini sampai moderasi aktif.')}
            </p>
          </Card>
        </aside>
      </div>
    </section>
  )
}

function RoomChip({ active, onClick, label, icon: Icon }: { active: boolean; onClick: () => void; label: string; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition',
        active ? 'border-brown-dark bg-brown-dark text-cream' : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-brown-dark',
      )}
    >
      {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {label}
    </button>
  )
}
