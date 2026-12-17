import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  ClipboardCheck,
  Lightbulb,
  Mic,
  NotebookPen,
  Smartphone,
  Sprout,
  Timer,
  TrendingUp,
  Users,
  Wind,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader, StatCard } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { ButtonLink } from '../../components/ui/Button'
import { PeekingBear, RestingPaw } from '../../components/ui/PeekingBear'
import { FlowerBear } from '../../components/ui/FlowerBear'
import { greeting } from '../../lib/format'
import { focusMinutes } from '../../lib/focus'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import type { MoodEntry, WellbeingCheck, FocusSession } from '../../api/schema'
import { useRemote } from '../connected/state'
import { RemoteState } from '../connected/shared'
import { CheckIn } from '../connected/CheckIn'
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
      to: '/app/user/journal?check=who5',
      cta: { en: 'Take the check', id: 'Mulai cek' },
    })
  if (week.length === 0)
    out.push({
      icon: CalendarCheck,
      text: { en: 'No check-ins yet this week. Naming a feeling is the first step.', id: 'Belum ada check-in minggu ini. Menamai perasaan adalah langkah pertama.' },
      to: '/app/user/journal',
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
      to: '/app/user/journal',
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
  const moodRemote = useRemote<MoodEntry[]>('/v1/mood-entries', true)
  const checksRemote = useRemote<WellbeingCheck[]>('/v1/wellbeing-checks', true)
  const focusRemote = useRemote<FocusSession[]>('/v1/focus-sessions', true)
  const moods = moodRemote.value
  const checks = checksRemote.value
  const focus = useMemo(() => focusMinutes(focusRemote.value, 7, now), [focusRemote.value, now])
  const weekCheckIns = moods ? moods.filter((m) => now - Date.parse(m.occurred_at) >= 0 && now - Date.parse(m.occurred_at) < 7 * DAY).length : null
  const who5 = checks?.find((c) => c.kind === 'who5')
  const digital = checks?.find((c) => c.kind === 'digital_balance')
  const insights = moods && checks ? buildInsights({ moods, checks, focus, now }) : []

  const quickActions = [
    { icon: ClipboardCheck, label: t('Wellbeing check', 'Cek kesejahteraan'), to: '/app/user/journal?check=who5' },
    { icon: Timer, label: t('Focus', 'Fokus'), to: '/app/user/focus' },
    { icon: Wind, label: t('Grounding', 'Grounding'), to: '/app/user/toolkit' },
    { icon: NotebookPen, label: t('Journal', 'Jurnal'), to: '/app/user/journal' },
    { icon: Users, label: t('Circle of Trust', 'Lingkar Kepercayaan'), to: '/app/user/circle' },
  ]

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.preferredName ?? t('there', 'teman')}.`}
        description={t('How are you feeling today?', 'Bagaimana perasaanmu hari ini?')}
      />

      {/* Row 1: daily motivation with the mood check-up inside it */}
      <DailyMotivation
        className="mb-5"
        aside={
          <div>
            <CheckIn
              compact
              entries={moodRemote.value}
              onSaved={() => {
                setNow(Date.now())
                moodRemote.reload()
              }}
            />
            <RemoteState remote={moodRemote} />
          </div>
        }
      />

      {/* Row 2: talk to Lumify + balance this week */}
      <div className="mb-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card padding="lg" className="group relative flex min-h-[320px] flex-col overflow-hidden border-apricot-200/70 bg-gradient-to-br from-apricot-100 via-apricot-50 to-custard-soft">
          <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-surface/60 blur-3xl" />
          {/* The bear peeks over the sign and waves; its body hides behind the sign. */}
          <div className="relative flex flex-1 flex-col pt-[92px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 w-48 -translate-x-1/2 transition-transform duration-500 ease-lumify group-hover:-translate-y-2"
            >
              <PeekingBear className="w-full" />
              <span className="heart-float absolute -left-3 top-3 text-base text-terracotta">♥</span>
              <span className="heart-float absolute -right-2 top-0 text-sm text-terracotta [animation-delay:1.5s]">♥</span>
            </div>
            <RestingPaw className="absolute left-[calc(50%+46px)] top-[66px] z-20 w-11 transition-transform duration-500 ease-lumify group-hover:-translate-y-0.5" />
            <div className="relative z-10 flex flex-1 flex-col rounded-[26px] bg-surface p-1.5 shadow-soft">
              <div className="flex flex-1 flex-col items-center rounded-[21px] border-2 border-dashed border-apricot-300 px-3 pb-4 pt-6 text-center sm:px-5 sm:pb-5">
                <h2 className="font-serif text-[24px] leading-tight text-brown-dark">{t('Talk to Lumify', 'Ngobrol dengan Lumify')}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-secondary">
                  {t(
                    'Voice or text, any time. Lumify listens first and never judges.',
                    'Suara atau teks, kapan saja. Lumify mendengar dulu dan tidak pernah menghakimi.',
                  )}
                </p>
                <ButtonLink to="/app/user/lumify" className="mt-5 w-full max-w-[15rem]">
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  {t('Start talking', 'Mulai ngobrol')}
                </ButtonLink>
              </div>
            </div>
          </div>
        </Card>

        <Card padding="lg" className="relative overflow-hidden border-sage/25 bg-gradient-to-br from-sage-soft via-surface to-surface">
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sage/15 blur-3xl" />
          <div className="relative">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-sage-deep">
              <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Grow · Weekly insights', 'Grow · Wawasan mingguan')}
            </p>
            <h2 className="mt-2 font-serif text-[26px] leading-tight text-brown-dark">
              {t('Your balance this week', 'Keseimbanganmu minggu ini')}
            </h2>
            <p className="mb-3 mt-4 flex items-center gap-1.5 text-sm font-semibold text-brown-dark">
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
        </Card>
      </div>

      {/* Row 3: this week's numbers */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon={CalendarCheck}
          label={t('Weekly check-ins', 'Check-in minggu ini')}
          value={weekCheckIns === null ? '—' : String(weekCheckIns)}
          hint={t('In the last 7 days', 'Dalam 7 hari terakhir')}
        />
        <StatCard
          icon={Timer}
          label={t('Focus this week', 'Fokus minggu ini')}
          value={`${focus} ${t('min', 'mnt')}`}
          hint={t('Minutes in focus sessions', 'Menit sesi fokus')}
        />
        <StatCard
          icon={ClipboardCheck}
          label="WHO-5"
          value={who5 ? String(who5.score) : '—'}
          hint={who5 ? t(bandLabel('who5', who5.band)) : t('Not taken', 'Belum diisi')}
        />
        <StatCard
          icon={Smartphone}
          label={t('Digital balance', 'Keseimbangan digital')}
          value={digital ? String(digital.score) : '—'}
          hint={digital ? t(bandLabel('digital_balance', digital.band)) : t('Not taken', 'Belum diisi')}
        />
      </div>

      {/* Row 4: quick actions, centred, with the flower bear beside (desktop) or below (smaller screens) */}
      <Card padding="none" className="flex flex-col items-center gap-4 overflow-hidden p-5 lg:flex-row lg:gap-6 lg:py-4 lg:pl-8 lg:pr-4">
        <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
          <h2 className="flex items-center gap-1.5 self-center text-[15px] font-semibold tracking-headline text-brown-dark lg:self-start">
            <Zap className="h-4 w-4 text-apricot-700" aria-hidden="true" />
            {t('Quick actions', 'Aksi cepat')}
          </h2>
          <nav aria-label={t('Quick actions', 'Aksi cepat')} className="flex flex-wrap justify-center gap-2 sm:gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                title={action.label}
                className="group flex w-[76px] flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center focus-visible:ring-2 focus-visible:ring-apricot"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-brown transition-all duration-300 group-hover:-translate-y-0.5 group-hover:bg-apricot group-hover:text-white">
                  <action.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-medium leading-tight text-ink-secondary group-hover:text-brown-dark">{action.label}</span>
              </Link>
            ))}
          </nav>
        </div>
        <FlowerBear className="-mb-5 shrink-0 lg:-mb-4" />
      </Card>

      <p className="mt-8 text-xs leading-relaxed text-ink-muted">
        {t('Lumify shows patterns, never diagnoses.', 'Lumify menampilkan pola, tidak pernah mendiagnosis.')}
      </p>
    </>
  )
}
