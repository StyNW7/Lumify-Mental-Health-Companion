import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FlipCard } from '../../components/dashboard/FlipCard'
import { LumifyBear, type BearPose } from '../../components/ui/LumifyBear'
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  ArrowRight,
  ArrowUpRight,
  Check,
  Plus,
  CalendarCheck,
  CheckCircle2,
  Download,
  Eye,
  GraduationCap,
  Hospital,
  ClipboardCheck,
  ClipboardCopy,
  Clock,
  ExternalLink,
  FileText,
  HeartPulse,
  Lock,
  Mic,
  NotebookPen,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Timer,
  UserRound,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../../api/client'
import type { FocusSession, Journal, MoodEntry, Referral, Session, SupportResource, WellbeingCheck } from '../../api/schema'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Badge'
import { Tabs } from '../../components/ui/Controls'
import { LumifyTooltip } from '../../components/charts/chartTheme'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { isMoodLevel, moodByValue, moodScale } from '../../lib/mood'
import { ProviderFinder } from '../../components/support/ProviderFinder'
import type { Need, Provider } from '../../lib/providers'
import { kindLabel } from '../../lib/providers'
import { readStorage, writeStorage } from '../../lib/storage'
import { RemoteState } from '../connected/shared'
import { useRemote, date, words } from '../connected/state'
import { bandLabel } from './WellbeingCheck'

const DAY = 86400000
type Period = 7 | 30 | 90

/** Common stressors, matched in the person's own journal words and tags. */
const triggerLexicon: { key: string; label: Text; words: string[] }[] = [
  { key: 'study', label: { en: 'Study & thesis', id: 'Kuliah & skripsi' }, words: ['skripsi', 'thesis', 'kuliah', 'tugas', 'assignment', 'dosen', 'lecture', 'campus', 'kampus', 'revisi'] },
  { key: 'exams', label: { en: 'Exams', id: 'Ujian' }, words: ['ujian', 'exam', 'uts', 'uas', 'quiz', 'kuis', 'nilai', 'grade', 'ipk', 'gpa'] },
  { key: 'deadlines', label: { en: 'Deadlines', id: 'Tenggat' }, words: ['deadline', 'tenggat', 'due', 'lembur', 'overtime'] },
  { key: 'work', label: { en: 'Work', id: 'Pekerjaan' }, words: ['kerja', 'work', 'kantor', 'office', 'boss', 'atasan', 'shift', 'part-time', 'paruh waktu'] },
  { key: 'family', label: { en: 'Family', id: 'Keluarga' }, words: ['keluarga', 'family', 'ibu', 'ayah', 'mama', 'papa', 'parents', 'orang tua', 'kakak', 'adik', 'mom', 'dad'] },
  { key: 'sleep', label: { en: 'Sleep', id: 'Tidur' }, words: ['tidur', 'sleep', 'insomnia', 'begadang', 'awake', 'terjaga', 'mimpi'] },
  { key: 'social', label: { en: 'Social media', id: 'Media sosial' }, words: ['instagram', 'tiktok', 'twitter', 'medsos', 'social media', 'scroll', 'doomscroll', 'feed', 'hp', 'phone', 'layar', 'screen'] },
  { key: 'lonely', label: { en: 'Loneliness', id: 'Kesepian' }, words: ['sendiri', 'alone', 'lonely', 'kesepian', 'rantau', 'homesick', 'isolated'] },
  { key: 'relationships', label: { en: 'Relationships', id: 'Hubungan' }, words: ['pacar', 'partner', 'teman', 'friend', 'putus', 'breakup', 'relationship', 'hubungan'] },
  { key: 'money', label: { en: 'Money', id: 'Keuangan' }, words: ['uang', 'money', 'biaya', 'bayar', 'rent', 'kos', 'utang', 'debt', 'gaji', 'salary'] },
  { key: 'health', label: { en: 'Health', id: 'Kesehatan' }, words: ['sakit', 'sick', 'pusing', 'headache', 'lelah', 'tired', 'capek', 'exhausted'] },
  { key: 'anxiety', label: { en: 'Worry & panic', id: 'Cemas & panik' }, words: ['cemas', 'anxious', 'anxiety', 'panik', 'panic', 'takut', 'afraid', 'overthinking', 'khawatir', 'worry'] },
]

const moodScore = (label: MoodEntry['label']) => (isMoodLevel(label) ? moodByValue[label].score : null)
const heavy = (m: MoodEntry) => m.label === 'low' || m.label === 'very_low'
const within = (iso: string, from: number, to: number) => {
  const t = Date.parse(iso)
  return t >= from && t < to
}

export default function SupportPage() {
  const { t, locale } = useLang()
  const { user } = useAuth()
  const { isDark } = useTheme()
  const { toast } = useToast()
  const [period, setPeriod] = useState<Period>(30)
  const moods = useRemote<MoodEntry[]>('/v1/mood-entries', true)
  const checks = useRemote<WellbeingCheck[]>('/v1/wellbeing-checks', true)
  const journals = useRemote<Journal[]>('/v1/journals', true)
  const focus = useRemote<FocusSession[]>('/v1/focus-sessions', true)
  const sessions = useRemote<Session[]>('/v1/sessions', true)
  const [notes, setNotes] = useState(() => readStorage<string>('lumify.support.notes', ''))
  const [provider, setProvider] = useState<Provider | null>(() => readStorage<Provider | null>('lumify.support.provider', null))
  const [pdfBusy, setPdfBusy] = useState<'download' | 'preview' | null>(null)
  const chooseProvider = (p: Provider | null) => {
    setProvider(p)
    writeStorage('lumify.support.provider', p)
    if (p) toast(t('Added to your report', 'Ditambahkan ke laporanmu'), { tone: 'success', description: p.name })
  }

  const [now] = useState(() => Date.now())
  const from = now - period * DAY
  const prevFrom = from - period * DAY

  const report = useMemo(() => {
    const all = moods.value ?? []
    const cur = all.filter((m) => within(m.occurred_at, from, now) && moodScore(m.label) !== null)
    const prev = all.filter((m) => within(m.occurred_at, prevFrom, from) && moodScore(m.label) !== null)
    const stability = (list: MoodEntry[]) => (list.length ? Math.round((list.filter((m) => !heavy(m)).length / list.length) * 100) : null)
    const heavyDays = (list: MoodEntry[]) => new Set(list.filter(heavy).map((m) => new Date(m.occurred_at).toDateString())).size
    const focusMin = (fromT: number, toT: number) => (focus.value ?? []).filter((f) => within(f.completed_at, fromT, toT)).reduce((a, f) => a + f.minutes, 0)
    const who5 = (checks.value ?? []).filter((c) => c.kind === 'who5')
    const digital = (checks.value ?? []).filter((c) => c.kind === 'digital_balance')
    const lateNight = cur.filter((m) => heavy(m) && (new Date(m.occurred_at).getHours() >= 22 || new Date(m.occurred_at).getHours() < 4)).length

    // Daily average score → 0..100 for the trend chart.
    const days: { day: string; score: number | null }[] = []
    for (let i = period - 1; i >= 0; i--) {
      const d = new Date(now - i * DAY)
      d.setHours(0, 0, 0, 0)
      const list = cur.filter((m) => within(m.occurred_at, d.getTime(), d.getTime() + DAY))
      const avg = list.length ? list.reduce((a, m) => a + (moodScore(m.label) ?? 3), 0) / list.length : null
      days.push({ day: d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }), score: avg === null ? null : Math.round(((avg - 1) / 4) * 100) })
    }
    // A three-day rolling average keeps one hard evening from hiding the overall direction.
    const smooth = days.map((d, i) => {
      const window = days.slice(Math.max(0, i - 2), i + 1).filter((x) => x.score !== null)
      return { day: d.day, score: d.score === null && !window.length ? null : window.length ? Math.round(window.reduce((a, x) => a + (x.score ?? 0), 0) / window.length) : null, raw: d.score }
    })

    // Trigger mapping from journal text.
    const texts = (journals.value ?? [])
      .filter((j) => within(j.created_at, now - Math.max(period, 30) * DAY, now))
      .map((j) => `${j.topic} ${j.reflection} ${j.insights.join(' ')}`.toLowerCase())
    const triggers = triggerLexicon
      .map((tr) => ({ ...tr, count: texts.filter((x) => tr.words.some((w) => x.includes(w))).length }))
      .filter((tr) => tr.count > 0)
      .sort((a, b) => b.count - a.count)

    const recentHeavy = cur.filter(heavy).slice(0, 2)
    return {
      cur,
      prev,
      stability: stability(cur),
      stabilityPrev: stability(prev),
      heavyDays: heavyDays(cur),
      heavyPrev: heavyDays(prev),
      focus: focusMin(from, now),
      focusPrev: focusMin(prevFrom, from),
      who5: who5[0] ?? null,
      who5Prev: who5[1] ?? null,
      digital: digital[0] ?? null,
      lateNight,
      days: smooth,
      triggers,
      recentHeavy,
      journalsInPeriod: (journals.value ?? []).filter((j) => within(j.created_at, from, now)).length,
      companionTalks: (sessions.value ?? []).filter((s) => s.device_id && within(s.started_at, from, now)).length,
    }
  }, [moods.value, checks.value, journals.value, focus.value, sessions.value, period, from, now, prevFrom, locale])

  const loading = moods.loading || checks.loading || journals.loading || focus.loading
  const concern = report.heavyDays >= 3 || report.who5?.band === 'low'
  const need: Need = concern && (report.who5?.band === 'low' || report.heavyDays >= 5) ? 'urgent' : concern ? 'soon' : 'routine'
  const recommendation = {
    urgent: {
      title: t('Talk to a professional this week', 'Bicaralah dengan tenaga profesional minggu ini'),
      text: t(
        'Several heavy days and a low WHO-5 score. A psychiatrist or psychologist can help most. With BPJS, start at your Puskesmas for a referral; a mental hospital (RSJ) also accepts walk-ins.',
        'Beberapa hari berat dan skor WHO-5 rendah. Psikiater atau psikolog paling bisa membantu. Dengan BPJS, mulai dari Puskesmas untuk rujukan; RS jiwa (RSJ) juga menerima pasien datang langsung.',
      ),
    },
    soon: {
      title: t('Book a psychologist in the next 1–2 weeks', 'Buat janji dengan psikolog dalam 1–2 minggu'),
      text: t(
        'Your check-ins show a heavier stretch. A psychologist or counsellor can help you work through it early. Puskesmas in many cities have psychologists covered by BPJS.',
        'Check-in-mu menunjukkan masa yang lebih berat. Psikolog atau konselor bisa membantumu lebih awal. Puskesmas di banyak kota punya psikolog yang ditanggung BPJS.',
      ),
    },
    routine: {
      title: t('A counsellor is welcome any time', 'Konselor boleh ditemui kapan saja'),
      text: t(
        'No warning signs right now. Talking to a counsellor or psychologist can still help you build coping skills and keep things steady.',
        'Tidak ada tanda peringatan saat ini. Bicara dengan konselor atau psikolog tetap membantu membangun keterampilan coping dan menjaga kestabilan.',
      ),
    },
  }[need]

  const summary: string[] = []
  if (report.cur.length) {
    summary.push(
      t(
        `${report.cur.length} mood check-ins in the last ${period} days; ${report.stability}% were okay or better.`,
        `${report.cur.length} check-in mood dalam ${period} hari terakhir; ${report.stability}% di antaranya biasa saja atau lebih baik.`,
      ),
    )
  } else summary.push(t('No mood check-ins in this period yet.', 'Belum ada check-in mood di periode ini.'))
  if (report.heavyDays)
    summary.push(t(`${report.heavyDays} day(s) with a low or very low mood.`, `${report.heavyDays} hari dengan mood rendah atau sangat rendah.`))
  if (report.lateNight)
    summary.push(
      t(
        `${report.lateNight} heavy check-in(s) happened late at night (10 PM–4 AM), which may relate to sleep.`,
        `${report.lateNight} check-in berat terjadi larut malam (22.00–04.00), mungkin berkaitan dengan tidur.`,
      ),
    )
  if (report.triggers.length)
    summary.push(
      t(
        `Themes that come up most in the journal: ${report.triggers.slice(0, 3).map((x) => x.label.en.toLowerCase()).join(', ')}.`,
        `Tema yang paling sering muncul di jurnal: ${report.triggers.slice(0, 3).map((x) => x.label.id.toLowerCase()).join(', ')}.`,
      ),
    )
  if (report.who5)
    summary.push(
      t(
        `Latest WHO-5 wellbeing score: ${report.who5.score}/100 (${bandLabel('who5', report.who5.band).en.toLowerCase()}).`,
        `Skor WHO-5 terakhir: ${report.who5.score}/100 (${bandLabel('who5', report.who5.band).id.toLowerCase()}).`,
      ),
    )
  if (report.focus)
    summary.push(t(`${report.focus} minutes of focused work with breaks.`, `${report.focus} menit kerja fokus dengan jeda.`))

  const focusAreas: string[] = []
  if (report.lateNight || report.triggers.some((x) => x.key === 'sleep')) focusAreas.push(t('Sleep routine and late-night worry', 'Rutinitas tidur dan cemas di malam hari'))
  if (report.triggers.some((x) => ['study', 'exams', 'deadlines', 'work'].includes(x.key))) focusAreas.push(t('Study or work pressure and boundaries', 'Tekanan kuliah/kerja dan batasan diri'))
  if (report.triggers.some((x) => x.key === 'family' || x.key === 'relationships')) focusAreas.push(t('Family and relationship stress', 'Stres keluarga dan hubungan'))
  if (report.triggers.some((x) => x.key === 'social')) focusAreas.push(t('Screen time and social comparison', 'Waktu layar dan perbandingan sosial'))
  if (!focusAreas.length) focusAreas.push(t('General wellbeing check-in and coping skills', 'Cek kesejahteraan umum dan keterampilan coping'))

  const reportText = [
    `Lumify · ${t('Wellbeing summary', 'Ringkasan kesejahteraan')} · ${user?.name ?? ''}`,
    `${t('Period', 'Periode')}: ${new Date(from).toLocaleDateString(locale)} – ${new Date(now).toLocaleDateString(locale)}`,
    '',
    ...summary.map((s) => `• ${s}`),
    '',
    `${t('Topics I want to discuss', 'Topik yang ingin dibahas')}:`,
    ...focusAreas.map((s) => `• ${s}`),
    notes ? `\n${t('My notes', 'Catatanku')}:\n${notes}` : '',
    '',
    t('Self-reported data from Lumify. Not a diagnosis.', 'Data yang dilaporkan sendiri dari Lumify. Bukan diagnosis.'),
  ].join('\n')

  const delta = (cur: number | null, prev: number | null, unit = '') =>
    cur === null || prev === null ? null : { value: cur - prev, label: `${cur - prev >= 0 ? '+' : ''}${cur - prev}${unit}` }

  async function exportPdf(mode: 'download' | 'preview') {
    setPdfBusy(mode)
    // Open the tab first, inside the click, so pop-up blockers allow it.
    const tab = mode === 'preview' ? window.open('', '_blank') : null
    try {
      const { buildReportPdf } = await import('../../lib/reportPdf')
      const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
      const activity = [
        ...(focus.value ?? []).map((f) => ({ at: f.completed_at, title: t('Focus session', 'Sesi fokus'), meta: `${f.minutes} ${t('min', 'mnt')}` })),
        ...(checks.value ?? []).map((c) => ({ at: c.created_at, title: c.kind === 'who5' ? 'WHO-5' : t('Digital balance check', 'Cek keseimbangan digital'), meta: `${c.score}/100 · ${t(bandLabel(c.kind, c.band))}` })),
        ...(journals.value ?? []).map((j) => ({ at: j.created_at, title: t('Journal entry', 'Jurnal'), meta: j.topic })),
        ...(sessions.value ?? []).filter((x) => x.device_id).map((x) => ({ at: x.started_at, title: t('Talk with Companion', 'Ngobrol lewat Companion'), meta: words(x.state) })),
      ]
        .filter((x) => Date.parse(x.at) >= from)
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
        .slice(0, 8)
        .map((x) => ({ date: fmt(x.at), title: x.title, meta: x.meta }))
      const doc = await buildReportPdf({
        t,
        name: user?.name ?? '',
        periodLabel: `${new Date(from).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} – ${new Date(now).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}`,
        generatedLabel: new Date().toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }),
        concern: concern
          ? {
              title: t('A heavy stretch shows in the check-ins', 'Check-in menunjukkan masa yang berat'),
              text: t(
                `${report.heavyDays} day(s) with a low or very low mood in the last ${period} days. This is a good moment to talk to a professional.`,
                `${report.heavyDays} hari dengan mood rendah atau sangat rendah dalam ${period} hari terakhir. Ini saat yang tepat untuk bicara dengan tenaga profesional.`,
              ),
            }
          : null,
        okText: t('No warning signs in this period. This report is shared to keep things steady and build coping skills.', 'Tidak ada tanda peringatan di periode ini. Laporan ini dibagikan untuk menjaga kestabilan dan membangun keterampilan coping.'),
        metrics: [
          { label: t('Mood stability', 'Stabilitas mood'), value: report.stability === null ? '-' : `${report.stability}%`, hint: t(`last ${period} days`, `${period} hari terakhir`), ...deltaPdf(delta(report.stability, report.stabilityPrev, '%')) },
          { label: t('Heavy days', 'Hari berat'), value: String(report.heavyDays), hint: t('low or very low mood', 'mood rendah/sangat rendah'), ...deltaPdf(report.prev.length ? delta(report.heavyDays, report.heavyPrev) : null, true) },
          { label: t('Focus minutes', 'Menit fokus'), value: String(report.focus), hint: t('with real breaks', 'dengan jeda'), ...deltaPdf(report.focusPrev ? delta(report.focus, report.focusPrev) : null) },
          { label: 'WHO-5', value: report.who5 ? `${report.who5.score}/100` : '-', hint: report.who5 ? t(bandLabel('who5', report.who5.band)) : t('not taken yet', 'belum diisi'), ...deltaPdf(report.who5 && report.who5Prev ? delta(report.who5.score, report.who5Prev.score) : null) },
        ],
        trend: report.days.map((d) => ({ day: d.day, score: d.score })),
        mix: moodScale.map((m) => ({ label: t(m.label), color: m.color, count: report.cur.filter((x) => x.label === m.value).length })),
        summary,
        focusAreas,
        themes: report.triggers.map((x) => ({ label: t(x.label), count: x.count })),
        activity,
        notes,
        recommendation,
        provider: provider
          ? { name: provider.name, kind: t(kindLabel[provider.kind]), address: provider.address, phone: provider.phone, distance: `${provider.km.toFixed(1)} km` }
          : null,
      })
      const file = `Lumify-${t('Wellbeing-Report', 'Laporan-Kesejahteraan')}-${new Date().toISOString().slice(0, 10)}.pdf`
      if (mode === 'download') {
        doc.save(file)
        toast(t('PDF downloaded', 'PDF terunduh'), { tone: 'success', description: file })
      } else {
        const url = String(doc.output('bloburl'))
        if (tab) {
          // Embed the PDF in the tab opened during the click; Chrome's viewer then shows it.
          tab.document.title = file
          tab.document.body.style.margin = '0'
          const frame = tab.document.createElement('iframe')
          frame.src = url
          frame.title = file
          frame.style.cssText = 'border:0;position:fixed;inset:0;width:100%;height:100%'
          tab.document.body.appendChild(frame)
        } else {
          doc.save(file)
        }
      }
    } catch {
      tab?.close()
      toast(t('Could not create the PDF', 'Gagal membuat PDF'), { tone: 'warning' })
    } finally {
      setPdfBusy(null)
    }
  }

  const grid = isDark ? '#2E2620' : '#EFE8DE'
  const axis = isDark ? '#8F8173' : '#A19389'

  return (
    <>
      <PageHeader
        title={t('Professional support', 'Bantuan profesional')}
        description={t(
          'From your own data to the right professional: a report you can hand over, nearby psychologists and Puskesmas ranked for you, and a tracker for each step. Nothing is shared unless you share it.',
          'Dari datamu sendiri ke tenaga profesional yang tepat: laporan yang bisa kamu serahkan, psikolog dan Puskesmas terdekat yang diurutkan untukmu, dan pelacak tiap langkah. Tidak ada yang dibagikan kecuali kamu sendiri yang membagikannya.',
        )}
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              variant="secondary"
              onClick={() =>
                void navigator.clipboard
                  ?.writeText(reportText)
                  .then(() => toast(t('Summary copied', 'Ringkasan disalin'), { tone: 'success' }))
                  .catch(() => toast(t('Could not copy', 'Gagal menyalin'), { tone: 'warning' }))
              }
            >
              <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
              {t('Copy summary', 'Salin ringkasan')}
            </Button>
            <Button variant="secondary" loading={pdfBusy === 'preview'} disabled={loading || !!pdfBusy} onClick={() => void exportPdf('preview')}>
              <Eye className="h-4 w-4" aria-hidden="true" />
              {t('Preview', 'Pratinjau')}
            </Button>
            <Button loading={pdfBusy === 'download'} disabled={loading || !!pdfBusy} onClick={() => void exportPdf('download')}>
              <Download className="h-4 w-4" aria-hidden="true" />
              {t('Download PDF', 'Unduh PDF')}
            </Button>
          </div>
        }
      />

      <StepNav need={need} provider={provider} />

      {/* Profile strip */}
      <Card id="report" padding="md" className="flex scroll-mt-24 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar initials={user?.avatarInitials ?? 'L'} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-brown-dark">{user?.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-sage-deep">
                <Lock className="h-3 w-3" aria-hidden="true" />
                {t('Private to you', 'Hanya untukmu')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-apricot-50 px-2.5 py-0.5 text-[11px] font-semibold text-apricot-800">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {t('You choose what to share', 'Kamu yang memilih apa yang dibagikan')}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              {t('Wellbeing report', 'Laporan kesejahteraan')} · {new Date(from).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} –{' '}
              {new Date(now).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>
        <Tabs<string>
          className="print:hidden"
          size="sm"
          value={String(period)}
          onChange={(v) => setPeriod(Number(v) as Period)}
          tabs={[
            { value: '7', label: t('7 days', '7 hari') },
            { value: '30', label: t('30 days', '30 hari') },
            { value: '90', label: t('90 days', '90 hari') },
          ]}
        />
      </Card>

      {loading ? (
        <div className="mt-5">
          <RemoteState remote={{ loading: true, error: '', reload: () => undefined }} />
        </div>
      ) : (
        <>
          {/* Alert banner */}
          {concern ? (
            <div className="mt-5 overflow-hidden rounded-3xl bg-gradient-to-r from-terracotta to-apricot-600 p-6 text-white shadow-lift">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-lg font-semibold">{t('A heavy stretch shows in your check-ins', 'Check-in-mu menunjukkan masa yang berat')}</p>
                    <p className="mt-1 text-sm text-white/85">
                      {t(
                        'This is a good moment to talk to a professional. You do not need to wait for things to get worse.',
                        'Ini saat yang tepat untuk bicara dengan tenaga profesional. Kamu tidak perlu menunggu keadaan memburuk.',
                      )}
                    </p>
                  </div>
                </div>
                <p className="font-serif text-5xl leading-none tabular">{report.heavyDays}</p>
              </div>
              {report.recentHeavy.length ? (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {report.recentHeavy.map((m) => (
                    <div key={m.id} className="rounded-2xl bg-white/15 px-4 py-3 text-sm backdrop-blur">
                      <p className="flex items-center gap-1.5 text-xs text-white/80">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {date(m.occurred_at)}
                      </p>
                      <p className="mt-0.5 font-semibold">
                        {words(m.label)} · {m.source === 'check_in' ? t('check-in', 'check-in') : t('from a chat', 'dari obrolan')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-5 flex items-center gap-3 rounded-3xl border border-sage/30 bg-sage-soft px-5 py-4 text-sm text-sage-deep">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              {t(
                'No warning signs in this period. Talking to a counsellor is still welcome any time, not only in a crisis.',
                'Tidak ada tanda peringatan di periode ini. Bicara dengan konselor tetap boleh kapan saja, tidak hanya saat krisis.',
              )}
            </div>
          )}

          {/* Stats */}
          <div className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Metric
              icon={HeartPulse}
              label={t('Mood stability', 'Stabilitas mood')}
              value={report.stability === null ? '—' : `${report.stability}%`}
              hint={t(`last ${period} days`, `${period} hari terakhir`)}
              delta={delta(report.stability, report.stabilityPrev, '%')}
            />
            <Metric
              icon={TrendingDown}
              label={t('Heavy days', 'Hari berat')}
              value={String(report.heavyDays)}
              hint={t('low or very low mood', 'mood rendah/sangat rendah')}
              delta={report.prev.length ? delta(report.heavyDays, report.heavyPrev) : null}
              invert
            />
            <Metric
              icon={Timer}
              label={t('Focus minutes', 'Menit fokus')}
              value={String(report.focus)}
              hint={t('with real breaks', 'dengan jeda sungguhan')}
              delta={report.focusPrev ? delta(report.focus, report.focusPrev) : null}
            />
            <Metric
              icon={ClipboardCheck}
              label="WHO-5"
              value={report.who5 ? `${report.who5.score}` : '—'}
              hint={report.who5 ? date(report.who5.created_at) : t('not taken yet', 'belum diisi')}
              delta={report.who5 && report.who5Prev ? delta(report.who5.score, report.who5Prev.score) : null}
            />
          </div>

          {/* Trend + summary */}
          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Card padding="lg">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Mood trend', 'Tren mood')}</h2>
                  <p className="text-sm text-ink-secondary">{t('3-day average of your check-ins (0 heavy – 100 great)', 'Rata-rata 3 hari check-in-mu (0 berat – 100 hebat)')}</p>
                </div>
              </div>
              {report.cur.length ? (
                <div className="mt-5 h-64 w-full min-w-0 xl:h-[21rem]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={report.days} margin={{ left: -18, right: 8, top: 8 }}>
                      <defs>
                        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#D4954D" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#D4954D" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <ReferenceArea y1={60} y2={100} fill="#6F9A6B" fillOpacity={0.07} />
                      <ReferenceArea y1={30} y2={60} fill="#E2BE6E" fillOpacity={0.08} />
                      <ReferenceArea y1={0} y2={30} fill="#B5654F" fillOpacity={0.08} />
                      <CartesianGrid stroke={grid} vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                      <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                      <Tooltip content={<LumifyTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="score"
                        name={t('Mood score', 'Skor mood')}
                        stroke="#C5863F"
                        strokeWidth={2.5}
                        fill="url(#trendFill)"
                        connectNulls
                        dot={{ r: 2.5, fill: '#C5863F', strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-16 text-center text-sm text-ink-secondary">{t('Check in a few times to see your trend.', 'Lakukan beberapa check-in untuk melihat trenmu.')}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-secondary">
                <Legend color="#6F9A6B" label={t('Steady', 'Stabil')} />
                <Legend color="#E2BE6E" label={t('Stressed', 'Tertekan')} />
                <Legend color="#B5654F" label={t('Heavy', 'Berat')} />
              </div>
            </Card>

            <Card padding="lg" className="flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Summary notes', 'Catatan ringkasan')}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-apricot-50 px-2.5 py-0.5 text-[11px] font-semibold text-apricot-800">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {t('Auto-generated', 'Otomatis')}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink">
                {summary.map((s) => (
                  <li key={s} className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-apricot" aria-hidden="true" />
                    {s}
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-2xl bg-cream p-4">
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-brown-soft">{t('Suggested focus for a session', 'Fokus yang disarankan untuk sesi')}</p>
                <ul className="mt-2 space-y-1.5 text-sm text-brown-dark">
                  {focusAreas.map((f) => (
                    <li key={f}>→ {f}</li>
                  ))}
                </ul>
              </div>
              <p className="mt-auto pt-4 text-[11px] text-ink-muted">
                {t('Built from your own check-ins, journals and focus data with simple rules. Not a diagnosis.', 'Disusun dari check-in, jurnal, dan data fokusmu dengan aturan sederhana. Bukan diagnosis.')}
              </p>
            </Card>
          </div>

          {/* Triggers + activity */}
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card padding="lg">
              <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('What weighs on you', 'Yang membebanimu')}</h2>
              <p className="text-sm text-ink-secondary">{t('Themes found in your journal entries', 'Tema yang ditemukan di jurnalmu')}</p>
              {report.triggers.length ? (
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  {report.triggers.map((tr, i) => {
                    const max = report.triggers[0].count
                    const strength = tr.count / max
                    return (
                      <span
                        key={tr.key}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border font-medium transition',
                          i < 3 ? 'border-transparent text-white' : 'border-line bg-surface text-brown-dark',
                        )}
                        style={{
                          padding: `${6 + strength * 6}px ${12 + strength * 8}px`,
                          fontSize: `${12 + strength * 4}px`,
                          background: i < 3 ? `rgba(181,101,79,${0.55 + strength * 0.4})` : undefined,
                        }}
                      >
                        {t(tr.label)}
                        <span className={cn('tabular text-[11px]', i < 3 ? 'text-white/80' : 'text-ink-muted')}>×{tr.count}</span>
                      </span>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-4 rounded-2xl bg-cream/70 p-4 text-sm text-ink-secondary">
                  {t('Write a few journal entries and recurring themes will show up here.', 'Tulis beberapa jurnal dan tema yang berulang akan muncul di sini.')}
                </p>
              )}
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-center">
                <MiniStat value={report.triggers.length} label={t('themes', 'tema')} />
                <MiniStat value={report.journalsInPeriod} label={t('journal entries', 'jurnal')} />
                <MiniStat value={report.companionTalks} label={t('Companion talks', 'obrolan Companion')} />
              </div>
            </Card>

            <Card padding="lg">
              <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Self-care activity', 'Aktivitas perawatan diri')}</h2>
              <p className="text-sm text-ink-secondary">{t('What you did to look after yourself', 'Yang kamu lakukan untuk merawat diri')}</p>
              <ActivityLog moods={report.cur} checks={checks.value ?? []} focus={focus.value ?? []} sessions={sessions.value ?? []} journals={journals.value ?? []} from={from} />
            </Card>
          </div>

          {/* Session prep */}
          <Card padding="lg" className="mt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset">
                  <NotebookPen className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Prepare for your session', 'Persiapan sesi konsultasi')}</h2>
                  <p className="text-sm text-ink-secondary">{t('Write down what you want to say, so nothing is forgotten in the room.', 'Tulis apa yang ingin kamu sampaikan, agar tidak ada yang terlupa saat sesi.')}</p>
                </div>
              </div>
            </div>
            <textarea
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value)
                writeStorage('lumify.support.notes', e.target.value)
              }}
              rows={5}
              maxLength={2000}
              placeholder={t(
                'e.g. Since exams started I sleep 4–5 hours and feel tense every evening. I want to learn how to calm down before bed…',
                'mis. Sejak ujian, aku tidur 4–5 jam dan merasa tegang setiap malam. Aku ingin belajar cara menenangkan diri sebelum tidur…',
              )}
              className="lined-paper mt-4 w-full resize-y rounded-2xl border border-line bg-cream-tint px-4 py-3 text-[15px] leading-[1.9] text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/15"
            />
            <p className="mt-2 text-xs text-ink-muted">{t('Saved on this device. Included when you copy or print the summary.', 'Tersimpan di perangkat ini. Disertakan saat kamu menyalin atau mencetak ringkasan.')}</p>
          </Card>
        </>
      )}

      <div className="mt-10">
        <ProviderFinder need={need} needTitle={recommendation.title} needText={recommendation.text} chosen={provider} onChoose={chooseProvider} />
      </div>

      <CareGuide />

      <Directory />
    </>
  )
}

function deltaPdf(d: { value: number; label: string } | null, invert = false) {
  if (!d) return {}
  return { delta: d.label, good: d.value === 0 ? null : invert ? d.value < 0 : d.value > 0 }
}

function StepNav({ need, provider }: { need: Need; provider: Provider | null }) {
  const { t } = useLang()
  const steps = [
    {
      href: '#report',
      title: t('Bring your story', 'Bawa ceritamu'),
      text: t('Your check-ins, turned into one page a professional can read in two minutes.', 'Check-in kamu, dirangkum jadi satu halaman yang bisa dibaca tenaga profesional dalam dua menit.'),
    },
    {
      href: '#finder',
      title: t('Find someone near you', 'Cari yang dekat denganmu'),
      text: provider
        ? t(`We would start with ${provider.name}.`, `Kami sarankan mulai dari ${provider.name}.`)
        : need === 'urgent'
          ? t('Somewhere you could go this week.', 'Tempat yang bisa kamu datangi minggu ini.')
          : t('Places that fit what you need, closest first.', 'Tempat yang cocok dengan kebutuhanmu, yang terdekat dulu.'),
    },
    {
      href: '#directory-section',
      title: t('Make the call', 'Hubungi mereka'),
      text: t('Hotlines, online counselling, and a place to note how it went.', 'Hotline, konseling daring, dan tempat mencatat bagaimana hasilnya.'),
    },
  ]
  return (
    <nav aria-label={t('Your path to support', 'Langkahmu menuju bantuan')} className="mb-6 print:hidden">
      <ol className="relative grid gap-5 md:grid-cols-3 md:gap-8">
        {/* The path that ties the three steps together */}
        <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="pointer-events-none absolute left-6 top-[22px] hidden h-10 w-[calc(100%-3rem)] md:block" aria-hidden="true">
          <path d="M10 18C180 -4 320 40 500 18S820 -4 990 18" fill="none" className="stroke-apricot-300" strokeWidth="2.5" strokeDasharray="2 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {steps.map((s, i) => (
          <li key={s.href} className="relative">
            <a href={s.href} className="group flex gap-4 md:block">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-apricot-300 bg-background font-serif text-2xl text-apricot-700 transition-colors group-hover:border-apricot group-hover:bg-apricot group-hover:text-white">
                {i + 1}
              </span>
              <span className="block min-w-0 md:mt-3">
                <span className="flex items-center gap-1.5 font-serif text-lg leading-snug text-brown-dark">
                  {s.title}
                  <ArrowRight className="h-4 w-4 text-apricot-700 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-ink-secondary">{s.text}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function CareGuide() {
  const { t } = useLang()
  const options: { icon: LucideIcon; pose: BearPose; title: string; who: string; when: string; cost: string }[] = [
    {
      icon: UserRound,
      pose: 'threeQuarter',
      title: t('Psychologist', 'Psikolog'),
      who: t('Talk therapy (e.g. CBT), assessment, coping skills.', 'Terapi bicara (mis. CBT), asesmen, keterampilan coping.'),
      when: t('Stress, anxiety, low mood, relationship or study problems.', 'Stres, cemas, mood turun, masalah hubungan atau kuliah.'),
      cost: t('Free at some Puskesmas with BPJS; private sessions commonly Rp150k–500k.', 'Gratis di sebagian Puskesmas dengan BPJS; sesi swasta umumnya Rp150–500 ribu.'),
    },
    {
      icon: Stethoscope,
      pose: 'working',
      title: t('Psychiatrist', 'Psikiater'),
      who: t('Medical doctor: diagnosis, medication when needed, therapy.', 'Dokter: diagnosis, obat bila perlu, terapi.'),
      when: t('Symptoms that last weeks, affect daily life, or thoughts of self-harm.', 'Gejala berminggu-minggu, mengganggu aktivitas, atau pikiran menyakiti diri.'),
      cost: t('Covered by BPJS through a Puskesmas referral to a hospital.', 'Ditanggung BPJS lewat rujukan Puskesmas ke rumah sakit.'),
    },
    {
      icon: Hospital,
      pose: 'wave',
      title: t('Puskesmas', 'Puskesmas'),
      who: t('Your first stop with BPJS. Doctors screen and refer; many have psychologists.', 'Pintu pertama dengan BPJS. Dokter menyaring dan merujuk; banyak yang punya psikolog.'),
      when: t('Not sure where to start, or cost is a concern.', 'Bingung mulai dari mana, atau khawatir biaya.'),
      cost: t('Free or very low cost with BPJS.', 'Gratis atau sangat murah dengan BPJS.'),
    },
    {
      icon: GraduationCap,
      pose: 'reading',
      title: t('Campus or school counsellor', 'Konselor kampus/sekolah'),
      who: t('Counselling units at universities and BK teachers at school.', 'Unit konseling di kampus dan guru BK di sekolah.'),
      when: t('Study pressure, adjusting to a new place, early support.', 'Tekanan belajar, adaptasi di tempat baru, dukungan awal.'),
      cost: t('Usually free for students.', 'Biasanya gratis untuk pelajar/mahasiswa.'),
    },
  ]
  const bring = [
    t('This Lumify report (PDF) and your own notes', 'Laporan Lumify ini (PDF) dan catatanmu sendiri'),
    t('KTP and BPJS card, plus the Puskesmas referral if you have one', 'KTP dan kartu BPJS, serta surat rujukan Puskesmas bila ada'),
    t('A list of any medicines or supplements you take', 'Daftar obat atau suplemen yang kamu konsumsi'),
    t('One sentence about what you hope will change', 'Satu kalimat tentang apa yang ingin kamu ubah'),
  ]
  const questions = [
    t('What do you think is going on for me?', 'Menurut Anda, apa yang sedang saya alami?'),
    t('What kind of help or therapy do you suggest?', 'Bantuan atau terapi apa yang Anda sarankan?'),
    t('How often should we meet, and for how long?', 'Seberapa sering kita perlu bertemu, dan untuk berapa lama?'),
    t('What can I do between sessions?', 'Apa yang bisa saya lakukan di antara sesi?'),
  ]
  return (
    <section className="mt-10 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" aria-labelledby="care-guide">
      <Card padding="lg">
        <h2 id="care-guide" className="text-[17px] font-semibold tracking-headline text-brown-dark">
          {t('Which professional do I need?', 'Tenaga profesional mana yang kubutuhkan?')}
        </h2>
        <p className="text-sm text-ink-secondary">{t('A quick guide to mental health care in Indonesia.', 'Panduan singkat layanan kesehatan jiwa di Indonesia.')}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {options.map((o) => (
            <FlipCard
              key={o.title}
              label={o.title}
              flipHint={t('Tap for details', 'Ketuk untuk detail')}
              backHint={t('Tap to flip back', 'Ketuk untuk kembali')}
              front={
                <div className="flex flex-col items-center text-center">
                  <div className="relative flex h-[148px] w-[168px] items-end justify-center">
                    <LumifyBear pose={o.pose} scale={0.6} />
                    <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-apricot-50 text-apricot-700 shadow-soft">
                      <o.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-4 font-semibold text-brown-dark">{o.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{o.who}</p>
                </div>
              }
              back={
                <div className="space-y-3">
                  <p className="flex items-center gap-2 font-semibold text-brown-dark">
                    <o.icon className="h-4 w-4 text-apricot-700" aria-hidden="true" />
                    {o.title}
                  </p>
                  <p className="text-xs leading-relaxed text-ink-secondary">{o.who}</p>
                  <div className="rounded-2xl bg-surface/70 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-apricot-700">{t('When to go', 'Kapan perlu')}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink">{o.when}</p>
                  </div>
                  <div className="rounded-2xl bg-surface/70 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-apricot-700">{t('Cost', 'Biaya')}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink">{o.cost}</p>
                  </div>
                </div>
              }
            />
          ))}
        </div>
      </Card>
      <Card padding="lg" tone="cream" className="mesh-warm flex flex-col">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-headline text-brown-dark">
          <BadgeCheck className="h-[18px] w-[18px] text-sage-deep" aria-hidden="true" />
          {t('Bring to your first session', 'Bawa ke sesi pertama')}
        </h2>
        <ul className="mt-4 space-y-2.5">
          {bring.map((b) => (
            <li key={b} className="flex gap-2.5 text-sm text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-deep" aria-hidden="true" />
              {b}
            </li>
          ))}
        </ul>
        <h3 className="mt-7 text-sm font-semibold text-brown-dark">{t('Questions you can ask', 'Pertanyaan yang bisa kamu ajukan')}</h3>
        <ol className="mt-3 space-y-2">
          {questions.map((q, i) => (
            <li key={q} className="flex gap-3 rounded-2xl bg-surface/70 px-3.5 py-2.5 text-sm text-ink">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-apricot-50 text-[11px] font-semibold text-apricot-700">
                {i + 1}
              </span>
              {q}
            </li>
          ))}
        </ol>
        <div className="mt-auto flex items-end gap-4 pt-8">
          <LumifyBear pose="love" scale={0.45} />
          <div className="mb-3 rounded-2xl rounded-bl-sm bg-surface px-4 py-3 text-sm leading-relaxed text-brown shadow-soft">
            <p className="font-semibold text-brown-dark">{t('You do not need the right words.', 'Kamu tidak perlu kata-kata yang tepat.')}</p>
            <p className="mt-0.5 text-ink-secondary">
              {t('Saying "I have not been feeling like myself" is a good start.', 'Bilang "Aku merasa tidak seperti biasanya" sudah jadi awal yang baik.')}
            </p>
          </div>
        </div>
        <p className="mt-5 rounded-2xl bg-surface/70 p-3.5 text-xs leading-relaxed text-ink-secondary">
          {t(
            'Feeling unsafe right now? Do not wait for an appointment: call 112 or SEJIWA 119 ext. 8, or go to the nearest emergency room (IGD).',
            'Merasa tidak aman sekarang? Jangan menunggu janji temu: hubungi 112 atau SEJIWA 119 ext. 8, atau datang ke IGD terdekat.',
          )}{' '}
          <Link to="/app/user/sos" className="font-semibold text-terracotta-dark underline underline-offset-2">
            {t('SOS help', 'Bantuan SOS')}
          </Link>
        </p>
      </Card>
    </section>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  )
}

function MiniStat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-serif text-[28px] leading-none text-brown-dark tabular">{value}</p>
      <p className="mt-1 text-[11px] text-ink-secondary">{label}</p>
    </div>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
  delta,
  invert,
}: {
  icon: LucideIcon
  label: string
  value: string
  hint: string
  delta: { value: number; label: string } | null
  invert?: boolean
}) {
  const good = delta ? (invert ? delta.value < 0 : delta.value > 0) : false
  const bad = delta ? (invert ? delta.value > 0 : delta.value < 0) : false
  return (
    <Card padding="md" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="text-[11px] text-ink-muted">{hint}</span>
      </div>
      <div>
        <p className="text-[30px] font-semibold leading-none tracking-headline text-brown-dark tabular">{value}</p>
        <p className="mt-1.5 text-sm text-ink-secondary">{label}</p>
      </div>
      {delta ? (
        <p className={cn('inline-flex items-center gap-1 text-xs font-medium', good ? 'text-sage-deep' : bad ? 'text-terracotta' : 'text-ink-muted')}>
          {delta.value >= 0 ? <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /> : <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />}
          {delta.label}
        </p>
      ) : null}
    </Card>
  )
}

function ActivityLog({
  moods,
  checks,
  focus,
  sessions,
  journals,
  from,
}: {
  moods: MoodEntry[]
  checks: WellbeingCheck[]
  focus: FocusSession[]
  sessions: Session[]
  journals: Journal[]
  from: number
}) {
  const { t } = useLang()
  const items = [
    ...focus.map((f) => ({ at: f.completed_at, icon: Timer, title: t('Focus session', 'Sesi fokus'), meta: `${f.minutes} ${t('min', 'mnt')}`, tone: 'apricot' })),
    ...sessions.filter((s) => s.device_id).map((s) => ({ at: s.started_at, icon: Mic, title: t('Talk with Companion', 'Ngobrol lewat Companion'), meta: words(s.state), tone: 'brown' })),
    ...checks.map((c) => ({ at: c.created_at, icon: ClipboardCheck, title: c.kind === 'who5' ? 'WHO-5' : t('Digital balance check', 'Cek keseimbangan digital'), meta: `${c.score}/100`, tone: 'sage' })),
    ...journals.map((j) => ({ at: j.created_at, icon: FileText, title: t('Journal entry', 'Jurnal'), meta: j.topic, tone: 'cream' })),
    ...moods.slice(0, 20).map((m) => ({ at: m.occurred_at, icon: Activity, title: t('Mood check-in', 'Check-in mood'), meta: words(m.label), tone: 'cream' })),
  ]
    .filter((x) => Date.parse(x.at) >= from)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 7)
  if (!items.length)
    return <p className="mt-4 rounded-2xl bg-cream/70 p-4 text-sm text-ink-secondary">{t('No activity in this period yet.', 'Belum ada aktivitas di periode ini.')}</p>
  return (
    <ol className="mt-4 space-y-1">
      {items.map((x, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-muted/60">
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              x.tone === 'apricot' ? 'bg-apricot-50 text-apricot-700' : x.tone === 'sage' ? 'bg-sage-soft text-sage-deep' : x.tone === 'brown' ? 'bg-brown-100 text-brown' : 'bg-cream text-brown-soft',
            )}
          >
            <x.icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-brown-dark">{x.title}</span>
            <span className="block truncate text-xs text-ink-muted">{x.meta}</span>
          </span>
          <span className="shrink-0 text-xs text-ink-muted">{date(x.at)}</span>
        </li>
      ))}
    </ol>
  )
}

/* ---------- Services directory & contact records ---------- */

const referralSteps: Referral['state'][] = ['considering', 'contacted', 'appointment_reported', 'closed']

function Directory() {
  const { t, locale } = useLang()
  const { toast } = useToast()
  const resources = useRemote<SupportResource[]>(`/v1/support-resources?locale=${locale}`, true)
  const referrals = useRemote<Referral[]>('/v1/referrals', true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  async function act(id: string, work: () => Promise<unknown>, message: string) {
    setBusy(id)
    setError('')
    try {
      await work()
      referrals.reload()
      toast(message, { tone: 'success' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section id="directory-section" className="mt-10 scroll-mt-24 print:hidden" aria-labelledby="directory">
      <div className="mb-4">
        <p className="eyebrow">{t('Step 3', 'Langkah 3')}</p>
        <h2 id="directory" className="mt-1 font-serif text-2xl text-brown-dark">
          {t('People you can reach today', 'Yang bisa kamu hubungi hari ini')}
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-secondary">
          {t('All of these work from anywhere in Indonesia. Lumify never books or calls for you; you choose when.', 'Semuanya bisa dihubungi dari mana saja di Indonesia. Lumify tidak pernah membuat janji atau menelepon untukmu; kamu yang memilih kapan.')}
        </p>
      </div>
      {error ? (
        <p role="alert" className="mb-3 text-sm text-terracotta-dark">
          {error}
        </p>
      ) : null}
      <RemoteState remote={resources} empty={!resources.value?.length} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {(() => {
            const all = resources.value ?? []
            const crisis = all.filter((r) => r.kind === 'crisis')
            const rest = all.filter((r) => r.kind !== 'crisis')
            const track = (r: (typeof all)[number]) => {
              const tracked = referrals.value?.some((x) => x.resource_id === r.id)
              return (
                <button
                  type="button"
                  disabled={tracked || busy === r.id}
                  onClick={() => void act(r.id, () => api('/v1/referrals', { method: 'POST', body: { resource_id: r.id } }), t('Added to your path', 'Ditambahkan ke langkahmu'))}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition',
                    tracked ? 'bg-sage-soft text-sage-deep' : 'text-ink-secondary hover:bg-cream hover:text-brown-dark',
                  )}
                >
                  {tracked ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                  {tracked ? t('On my path', 'Ada di langkahku') : t('Add to my path', 'Tambah ke langkahku')}
                </button>
              )
            }
            return (
              <>
                {crisis.map((r) => {
                  // Some lines only carry the number in their name, e.g. "(119 ext. 8)".
                  const dial = r.phone ?? r.name.match(/\b(\d{3})\b/)?.[1]
                  return (
                  <div key={r.id} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-terracotta-soft via-cream to-surface p-5 sm:p-6">
                    <p className="text-xs font-semibold text-terracotta-dark">{t('If it feels too heavy right now', 'Kalau sekarang terasa terlalu berat')}</p>
                    <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-serif text-xl text-brown-dark">{r.name}</h3>
                        <p className="mt-1 text-sm text-ink-secondary">{r.availability_text}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {dial ? (
                          <a href={`tel:${dial}`} className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:brightness-110">
                            <Phone className="h-4 w-4" aria-hidden="true" />
                            {t('Call', 'Telepon')} {dial}
                          </a>
                        ) : null}
                        <a href={r.access_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-brown-dark hover:bg-surface/70">
                          {t('More info', 'Info lebih lanjut')}
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        {track(r)}
                      </div>
                    </div>
                  </div>
                  )
                })}

                {rest.length ? (
                  <Card padding="none" className="overflow-hidden">
                    <ul className="divide-y divide-line/70">
                      {rest.map((r) => (
                        <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6">
                          <div className="min-w-0 flex-1">
                            <a
                              href={r.access_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group inline-flex items-center gap-1.5 font-semibold text-brown-dark hover:text-apricot-700"
                            >
                              {r.name}
                              <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-apricot-700" aria-hidden="true" />
                            </a>
                            <p className="mt-0.5 text-sm text-ink-secondary">
                              <span className="text-ink-muted">{words(r.kind)}</span>
                              {' · '}
                              {r.availability_text}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {r.phone ? (
                              <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brown-dark hover:bg-cream">
                                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                                {r.phone}
                              </a>
                            ) : null}
                            {track(r)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Card>
                ) : null}
              </>
            )
          })()}
        </div>

        <Card padding="lg" className="self-start">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
            <CalendarCheck className="h-4 w-4 text-apricot-700" aria-hidden="true" />
            {t('My path to support', 'Langkahku menuju bantuan')}
          </h3>
          <p className="mt-1 text-xs text-ink-secondary">{t('Update each step yourself. Only you see this.', 'Perbarui setiap langkah sendiri. Hanya kamu yang melihat ini.')}</p>
          <RemoteState remote={referrals} />
          {referrals.value && !referrals.value.length ? (
            <p className="mt-4 rounded-2xl bg-cream/70 p-4 text-sm text-ink-secondary">
              {t('Choose “Track my progress” on a service to start.', 'Pilih “Lacak progresku” pada sebuah layanan untuk memulai.')}
            </p>
          ) : null}
          <ul className="mt-4 space-y-4">
            {referrals.value?.map((r) => {
              const name = resources.value?.find((x) => x.id === r.resource_id)?.name ?? t('Support resource', 'Layanan dukungan')
              const step = referralSteps.indexOf(r.state)
              return (
                <li key={r.id} className="rounded-2xl border border-line p-4 [container-type:inline-size]">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-brown-dark">{name}</p>
                    <button
                      type="button"
                      disabled={busy === r.id}
                      onClick={() => void act(r.id, () => api(`/v1/referrals/${r.id}`, { method: 'DELETE' }), t('Removed', 'Dihapus'))}
                      className="text-[11px] text-ink-muted hover:text-terracotta-dark"
                    >
                      {t('Remove', 'Hapus')}
                    </button>
                  </div>
                  <ol className="mt-3 grid grid-cols-2 gap-x-1.5 gap-y-2.5 [@container(min-width:17rem)]:grid-cols-4">
                    {referralSteps.map((s, i) => (
                      <li key={s}>
                        <button
                          type="button"
                          disabled={busy === r.id || s === r.state}
                          onClick={() =>
                            void act(
                              r.id,
                              () => api(`/v1/referrals/${r.id}`, { method: 'PATCH', body: { state: s, version: r.version } }),
                              t('Progress updated', 'Progres diperbarui'),
                            )
                          }
                          className="group w-full text-left"
                        >
                          <span className={cn('block h-1.5 rounded-full transition', i <= step ? 'bg-apricot' : 'bg-muted-deep group-hover:bg-apricot-200')} />
                          <span className={cn('mt-1.5 block text-[10.5px] leading-tight', i === step ? 'font-semibold text-brown-dark' : 'text-ink-muted')}>{words(s)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
    </section>
  )
}
