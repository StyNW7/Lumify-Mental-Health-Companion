import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  ClipboardCheck,
  Cpu,
  Lightbulb,
  Mic,
  NotebookPen,
  Smartphone,
  Sparkles,
  Sprout,
  Timer,
  TrendingUp,
  Users,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader, StatCard } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ChartCard } from '../../components/charts/chartTheme'
import { greeting } from '../../lib/format'
import { focusMinutes } from '../../lib/focus'
import { cn } from '../../lib/cn'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import type { MoodEntry, Journal, Contact, Device, Preferences, Trends, WellbeingCheck, FocusSession } from '../../api/schema'
import { trendRange } from '../../api/dates'
import { useRemote, date, words } from '../connected/state'
import { RemoteState } from '../connected/shared'
import { CheckIn } from '../connected/CheckIn'
import { TrendChart } from '../connected/TrendChart'
import { DailyMotivation } from '../../components/dashboard/Wellbeing'
import { bandLabel } from './WellbeingCheck'

const DAY = 86400000

interface Insight {
  icon: LucideIcon
  text: Text
  to: string
  cta: Text
}

/** Plain-language, rule-based suggestions from the week's own data. */
function buildInsights(input: {
  moods: MoodEntry[]
  checks: WellbeingCheck[]
  focus: number
  now: number
}): Insight[] {
  const { moods, checks, focus, now } = input
  const week = moods.filter((m) => now - Date.parse(m.occurred_at) < 7 * DAY)
  const heavy = week.filter((m) => m.label === 'very_low' || m.label === 'low').length
  const who5 = checks.find((c) => c.kind === 'who5')
  const digital = checks.find((c) => c.kind === 'digital_balance')
  const out: Insight[] = []
  if (who5 && who5.band !== 'good')
    out.push({
      icon: ClipboardCheck,
      text: {
        en: `Your last WHO-5 score was ${who5.score}/100. A talk with someone you trust can lift the load.`,
        id: `Skor WHO-5 terakhirmu ${who5.score}/100. Bicara dengan orang yang kamu percaya bisa meringankan beban.`,
      },
      to: who5.band === 'low' ? '/app/user/support' : '/app/user/circle',
      cta: who5.band === 'low' ? { en: 'Find support', id: 'Cari dukungan' } : { en: 'Reach out', id: 'Hubungi' },
    })
  if (heavy >= 2)
    out.push({
      icon: Wind,
      text: {
        en: `${heavy} heavy days this week. Try a 2-minute breathing break before the evening.`,
        id: `${heavy} hari terasa berat minggu ini. Coba jeda napas 2 menit sebelum malam.`,
      },
      to: '/app/user/toolkit',
      cta: { en: 'Breathe now', id: 'Bernapas sekarang' },
    })
  if (digital && digital.band !== 'good')
    out.push({
      icon: Smartphone,
      text: {
        en: `Digital balance ${digital.score}/100. Set a digital sunset tonight and keep the phone out of bed.`,
        id: `Keseimbangan digital ${digital.score}/100. Atur digital sunset malam ini dan jauhkan ponsel dari tempat tidur.`,
      },
      to: '/app/user/focus',
      cta: { en: 'Plan wind-down', id: 'Atur waktu tidur' },
    })
  if (focus < 50)
    out.push({
      icon: Timer,
      text: {
        en: 'One 25-minute focus block with a real break beats hours of half-attention.',
        id: 'Satu blok fokus 25 menit dengan jeda sungguhan lebih baik daripada berjam-jam setengah fokus.',
      },
      to: '/app/user/focus',
      cta: { en: 'Start focus', id: 'Mulai fokus' },
    })
  if (!who5 || now - Date.parse(who5.created_at) > 14 * DAY)
    out.push({
      icon: ClipboardCheck,
      text: who5
        ? {
            en: 'It has been two weeks since your last wellbeing check. It takes about a minute.',
            id: 'Sudah dua minggu sejak cek kesejahteraan terakhirmu. Hanya sekitar satu menit.',
          }
        : {
            en: 'Take your first WHO-5 wellbeing check. Five questions, about a minute.',
            id: 'Coba cek kesejahteraan WHO-5 pertamamu. Lima pertanyaan, sekitar satu menit.',
          },
      to: '/app/user/check',
      cta: { en: 'Take the check', id: 'Mulai cek' },
    })
  if (week.length === 0)
    out.push({
      icon: CalendarCheck,
      text: { en: 'No check-ins yet this week. Naming a feeling is the first step.', id: 'Belum ada check-in minggu ini. Menamai perasaan adalah langkah pertama.' },
      to: '/app/user/mood',
      cta: { en: 'Check in', id: 'Check-in' },
    })
  // Grow: celebrate progress the person made, from their own history.
  const who5s = checks.filter((c) => c.kind === 'who5')
  const digitals = checks.filter((c) => c.kind === 'digital_balance')
  const lowestWho5 = who5s.reduce((min, c) => Math.min(min, c.score), 101)
  if (who5 && who5s.length > 1 && who5.score - lowestWho5 >= 10)
    out.push({
      icon: TrendingUp,
      text: {
        en: `Your WHO-5 rose from ${lowestWho5} to ${who5.score}. Notice what helped, and keep it.`,
        id: `Skor WHO-5-mu naik dari ${lowestWho5} ke ${who5.score}. Perhatikan apa yang membantu, lalu pertahankan.`,
      },
      to: '/app/user/check',
      cta: { en: 'See trend', id: 'Lihat tren' },
    })
  if (digital && digitals.length > 1 && digital.score > digitals[digitals.length - 1].score)
    out.push({
      icon: Smartphone,
      text: {
        en: `Digital balance improved to ${digital.score}/100. Your wind-down routine is working.`,
        id: `Keseimbangan digital membaik ke ${digital.score}/100. Rutinitas sebelum tidurmu berhasil.`,
      },
      to: '/app/user/focus',
      cta: { en: 'Keep it up', id: 'Pertahankan' },
    })
  if (focus >= 50)
    out.push({
      icon: Timer,
      text: {
        en: `${focus} focused minutes this week, with real breaks in between. That is how productivity stays healthy.`,
        id: `${focus} menit fokus minggu ini, dengan jeda sungguhan di antaranya. Begitulah produktivitas tetap sehat.`,
      },
      to: '/app/user/focus',
      cta: { en: 'Start focus', id: 'Mulai fokus' },
    })
  if (out.length === 0)
    out.push({
      icon: Sprout,
      text: {
        en: 'A steady week. Keep your small habits going, and thank yourself for them.',
        id: 'Minggu yang stabil. Teruskan kebiasaan kecilmu, dan berterima kasihlah pada dirimu.',
      },
      to: '/app/user/motivation',
      cta: { en: 'Daily motivation', id: 'Motivasi harian' },
    })
  return out.slice(0, 3)
}

export default function Overview() {
  const { user } = useAuth()
  const { t } = useLang()
  const [now, setNow] = useState(() => Date.now())
  const navigate = useNavigate()
  const moodRemote = useRemote<MoodEntry[]>('/v1/mood-entries', true)
  const journalRemote = useRemote<Journal[]>('/v1/journals', true)
  const contactsRemote = useRemote<Contact[]>('/v1/trusted-contacts', true)
  const deviceRemote = useRemote<Device[]>('/v1/devices', true)
  const preferenceRemote = useRemote<Preferences>('/v1/me/preferences')
  const checksRemote = useRemote<WellbeingCheck[]>('/v1/wellbeing-checks', true)
  const focusRemote = useRemote<FocusSession[]>('/v1/focus-sessions', true)
  const trend = useRemote<Trends>(`/v1/mood-trends?${trendRange()}`)
  const moods = moodRemote.value
  const journal = journalRemote.value
  const contacts = contactsRemote.value
  const checks = checksRemote.value
  const latestReflection = journal?.[0]
  const activeContacts = contacts?.filter((c) => c.status === 'active').length ?? 0
  const device = deviceRemote.value?.find((d) => d.status !== 'revoked')
  const personalization = preferenceRemote.value
  const focus = useMemo(() => focusMinutes(focusRemote.value, 7, now), [focusRemote.value, now])
  const weekCheckIns = moods ? moods.filter((m) => now - Date.parse(m.occurred_at) >= 0 && now - Date.parse(m.occurred_at) < 7 * DAY).length : null
  const who5 = checks?.find((c) => c.kind === 'who5')
  const digital = checks?.find((c) => c.kind === 'digital_balance')
  const insights = moods && checks ? buildInsights({ moods, checks, focus, now }) : []

  const quickActions = [
    { icon: Mic, label: t('Talk to Lumify', 'Ngobrol dengan Lumify'), detail: t('Voice or text, any time', 'Suara atau teks, kapan saja'), to: '/app/user/lumify' },
    { icon: ClipboardCheck, label: t('Wellbeing check', 'Cek kesejahteraan'), detail: t('WHO-5 and digital balance', 'WHO-5 dan keseimbangan digital'), to: '/app/user/check' },
    { icon: Timer, label: t('Focus session', 'Sesi fokus'), detail: t('Deep work, mindful breaks', 'Fokus, lalu jeda sadar'), to: '/app/user/focus' },
    { icon: Wind, label: t('Start grounding', 'Mulai grounding'), detail: t('Take a moment to settle', 'Tenangkan diri sejenak'), to: '/app/user/toolkit' },
  ]

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.preferredName ?? t('there', 'teman')}.`}
        description={t(
          'How are you feeling today? There is no wrong answer, and you can skip this.',
          'Bagaimana perasaanmu hari ini? Tidak ada jawaban yang salah, dan kamu boleh melewatinya.',
        )}
        action={
          <ButtonLink to="/app/user/lumify" size="lg">
            <Mic className="h-4 w-4" aria-hidden="true" />
            {t('Talk to Lumify', 'Ngobrol dengan Lumify')}
          </ButtonLink>
        }
      />

      <DailyMotivation className="mb-5" />

      <CheckIn
        entries={moodRemote.value}
        onSaved={() => {
          setNow(Date.now())
          moodRemote.reload()
          trend.reload()
        }}
      />
      <RemoteState remote={moodRemote} />

      {/* Weekly insights: the Grow step, built from this week's own data */}
      <Card padding="lg" className="relative mb-5 overflow-hidden border-sage/25 bg-gradient-to-br from-sage-soft via-surface to-surface">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sage/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row">
          <div className="lg:w-[38%]">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-sage-deep">
              <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Grow · Weekly insights', 'Grow · Wawasan mingguan')}
            </p>
            <h2 className="mt-2 font-serif text-[26px] leading-tight text-brown-dark">
              {t('Your balance this week', 'Keseimbanganmu minggu ini')}
            </h2>
            <dl className="mt-5 grid grid-cols-2 gap-2.5">
              {[
                { label: t('Check-ins', 'Check-in'), value: weekCheckIns ?? '—' },
                { label: t('Focus minutes', 'Menit fokus'), value: focus },
                {
                  label: 'WHO-5',
                  value: who5 ? `${who5.score}` : '—',
                  hint: who5 ? t(bandLabel('who5', who5.band)) : t('Not taken', 'Belum diisi'),
                },
                {
                  label: t('Digital balance', 'Keseimbangan digital'),
                  value: digital ? `${digital.score}` : '—',
                  hint: digital ? t(bandLabel('digital_balance', digital.band)) : t('Not taken', 'Belum diisi'),
                },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-line bg-surface/80 p-3">
                  <dt className="text-[11px] font-medium text-ink-muted">{item.label}</dt>
                  <dd className="mt-0.5 font-serif text-[26px] leading-none text-brown-dark tabular">{item.value}</dd>
                  {'hint' in item && item.hint ? <dd className="mt-1 text-[11px] text-ink-secondary">{item.hint}</dd> : null}
                </div>
              ))}
            </dl>
          </div>
          <div className="min-w-0 flex-1">
            <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-brown-dark">
              <Lightbulb className="h-4 w-4 text-apricot-700" aria-hidden="true" />
              {t('Small next steps', 'Langkah kecil berikutnya')}
            </p>
            <RemoteState remote={checksRemote} />
            <ul className="space-y-2.5">
              {insights.map((insight) => (
                <li key={insight.text.en} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-brown">
                    <insight.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <p className="flex-1 text-sm leading-relaxed text-ink-secondary">{t(insight.text)}</p>
                  <Link
                    to={insight.to}
                    className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-apricot-700 hover:underline"
                  >
                    {t(insight.cta)}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-muted">
              {t('Suggestions come from your own check-ins, never a diagnosis.', 'Saran berasal dari check-in-mu sendiri, bukan diagnosis.')}
            </p>
          </div>
        </div>
      </Card>

      {/* Summary cards */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon={CalendarCheck}
          label={t('Weekly check-ins', 'Check-in minggu ini')}
          value={weekCheckIns === null ? '—' : String(weekCheckIns)}
          hint={t('In the last 7 days', 'Dalam 7 hari terakhir')}
        />
        <StatCard
          icon={NotebookPen}
          label={t('Saved reflections', 'Refleksi tersimpan')}
          value={journal ? String(journal.length) : '—'}
          hint={t('Your private journal', 'Jurnal pribadimu')}
        />
        <StatCard
          icon={Timer}
          label={t('Focus this week', 'Fokus minggu ini')}
          value={`${focus} ${t('min', 'mnt')}`}
          hint={t('Minutes in focus sessions', 'Menit sesi fokus')}
        />
        <StatCard
          icon={Users}
          label={t('Trusted people', 'Orang terpercaya')}
          value={contacts ? String(activeContacts) : '—'}
          hint={t('Active in your circle', 'Aktif di lingkaranmu')}
        />
      </div>

      {/* Trend + reflection */}
      <div className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ChartCard
          title={t('Your month at a glance', 'Sebulan dalam sekejap')}
          height="auto"
          description={t('Drawn from your own check-ins and conversations.', 'Dari check-in dan percakapanmu sendiri.')}
          action={
            <Link to="/app/user/mood" className="inline-flex items-center gap-1 text-sm font-medium text-brown transition-colors hover:text-apricot">
              {t('View patterns', 'Lihat pola')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
          footer={
            <p className="text-sm leading-relaxed text-ink-secondary">
              {t('Counts of your saved mood labels. No diagnosis is inferred.', 'Jumlah label mood yang kamu simpan. Tidak ada diagnosis yang disimpulkan.')}
            </p>
          }
        >
          <RemoteState remote={trend} />
          {trend.value && <TrendChart value={trend.value} />}
        </ChartCard>

        <Card padding="lg" className="flex flex-col">
          <RemoteState remote={journalRemote} />
          <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Recent reflection', 'Refleksi terbaru')}</h2>
          {latestReflection ? (
            <>
              <p className="mt-4 text-xs text-ink-muted">{date(latestReflection.created_at)}</p>
              <h3 className="mt-1.5 font-serif text-2xl leading-snug text-brown-dark">{latestReflection.topic}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-secondary">{latestReflection.reflection}</p>
              <div className="mt-6">
                <Button variant="secondary" fullWidth onClick={() => navigate('/app/user/journal')}>
                  {t('Open reflection', 'Buka refleksi')}
                </Button>
              </div>
              <p className="mt-3 text-center text-xs text-ink-muted">{t('Only you can see this reflection.', 'Hanya kamu yang bisa melihat refleksi ini.')}</p>
            </>
          ) : (
            <>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-secondary">
                {t(
                  'Your reflections will appear here when you choose to save something from a conversation.',
                  'Refleksimu akan muncul di sini saat kamu memilih menyimpan sesuatu dari percakapan.',
                )}
              </p>
              <div className="mt-6">
                <Button variant="secondary" fullWidth onClick={() => navigate('/app/user/lumify')}>
                  {t('Start a conversation', 'Mulai percakapan')}
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Quick support */}
      <section aria-labelledby="quick-support" className="mb-5">
        <h2 id="quick-support" className="mb-4 text-[17px] font-semibold tracking-headline text-brown-dark">
          {t('Quick support', 'Dukungan cepat')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.to} to={action.to} className="group text-left">
              <Card interactive padding="none" className="h-full p-4 sm:p-7 lg:p-8">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown transition-colors duration-300 group-hover:bg-apricot group-hover:text-white">
                  <action.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[15px] font-semibold leading-snug text-brown-dark sm:mt-5 sm:text-base">{action.label}</p>
                <p className="mt-1 text-sm text-ink-secondary">{action.detail}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Companion + personalization status */}
      <RemoteState remote={contactsRemote} />
      <RemoteState remote={deviceRemote} />
      <RemoteState remote={preferenceRemote} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Card padding="lg" className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-brown">
            <Cpu className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 basis-36">
            <p className="text-sm font-semibold text-brown-dark">
              {device
                ? device.name
                : deviceRemote.value
                  ? t('No companion paired', 'Belum ada Companion terhubung')
                  : t('Device status unavailable', 'Status perangkat tidak tersedia')}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {device
                ? `${words(device.status)} · ${device.battery_percent === null ? t('Battery not reported', 'Baterai belum dilaporkan') : `${t('battery', 'baterai')} ${device.battery_percent}%`}`
                : t('The app works fully without hardware.', 'Aplikasi berfungsi penuh tanpa perangkat keras.')}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/app/user/device')}>
            {device ? t('Manage', 'Kelola') : t('Pair', 'Hubungkan')}
          </Button>
        </Card>

        <Card padding="lg" className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-brown">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 basis-36">
            <p className="text-sm font-semibold text-brown-dark">
              {personalization
                ? `${t('Personality', 'Kepribadian')}: ${words(personalization.personality)}`
                : t('Preferences unavailable', 'Preferensi tidak tersedia')}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {personalization?.listen_first
                ? t('Lumify listens before suggesting', 'Lumify mendengar dulu sebelum menyarankan')
                : t('Lumify offers suggestions sooner', 'Lumify memberi saran lebih cepat')}
              {personalization?.memory_enabled
                ? t(' and may use saved memories.', ' dan boleh memakai memori tersimpan.')
                : t(' and does not use memories.', ' dan tidak memakai memori.')}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/app/user/personalization')}>
            {t('Adjust', 'Atur')}
          </Button>
        </Card>
      </div>

      <p className={cn('mt-8 text-xs leading-relaxed text-ink-muted')}>
        {t('Lumify shows patterns, never diagnoses.', 'Lumify menampilkan pola, tidak pernah mendiagnosis.')}
      </p>
    </>
  )
}
