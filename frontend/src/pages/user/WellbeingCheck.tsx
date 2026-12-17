import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, LifeBuoy, Mic, RotateCcw, Smartphone, Timer, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api } from '../../api/client'
import type { WellbeingCheck } from '../../api/schema'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { RadialProgress } from '../../components/ui/Controls'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { RemoteState, Feedback } from '../connected/shared'
import { useAction, useRemote, date } from '../connected/state'

type Kind = WellbeingCheck['kind']
type Band = WellbeingCheck['band']

interface CheckDef {
  kind: Kind
  icon: LucideIcon
  title: Text
  intro: Text
  questions: Text[]
  options: Text[]
  source: Text
}

/** WHO-5 Well-Being Index (WHO, 1998). Over the last two weeks. */
const who5: CheckDef = {
  kind: 'who5',
  icon: ClipboardCheck,
  title: { en: 'WHO-5 wellbeing check', id: 'Cek kesejahteraan WHO-5' },
  intro: {
    en: 'Over the last two weeks, how often has each statement been true for you?',
    id: 'Dalam dua minggu terakhir, seberapa sering pernyataan ini sesuai denganmu?',
  },
  questions: [
    { en: 'I have felt cheerful and in good spirits.', id: 'Aku merasa ceria dan bersemangat.' },
    { en: 'I have felt calm and relaxed.', id: 'Aku merasa tenang dan rileks.' },
    { en: 'I have felt active and vigorous.', id: 'Aku merasa aktif dan bertenaga.' },
    { en: 'I woke up feeling fresh and rested.', id: 'Aku bangun dengan perasaan segar dan cukup istirahat.' },
    { en: 'My daily life has been filled with things that interest me.', id: 'Hari-hariku dipenuhi hal-hal yang menarik bagiku.' },
  ],
  options: [
    { en: 'At no time', id: 'Tidak pernah' },
    { en: 'Some of the time', id: 'Sesekali' },
    { en: 'Less than half', id: 'Kurang dari separuh' },
    { en: 'More than half', id: 'Lebih dari separuh' },
    { en: 'Most of the time', id: 'Hampir selalu' },
    { en: 'All of the time', id: 'Selalu' },
  ],
  source: { en: 'WHO-5 Well-Being Index, World Health Organization', id: 'Indeks Kesejahteraan WHO-5, Organisasi Kesehatan Dunia' },
}

const digital: CheckDef = {
  kind: 'digital_balance',
  icon: Smartphone,
  title: { en: 'Digital balance check', id: 'Cek keseimbangan digital' },
  intro: {
    en: 'Think about a typical week. How often does this happen?',
    id: 'Bayangkan minggu yang biasa. Seberapa sering ini terjadi?',
  },
  questions: [
    { en: 'I put my phone away at least 30 minutes before sleep.', id: 'Aku menjauhkan ponsel minimal 30 menit sebelum tidur.' },
    { en: 'I take short screen-free breaks while working or studying.', id: 'Aku mengambil jeda singkat tanpa layar saat bekerja atau belajar.' },
    { en: 'I can focus on one task without checking notifications.', id: 'Aku bisa fokus pada satu tugas tanpa mengecek notifikasi.' },
    { en: 'I stop scrolling when I notice it makes me feel worse.', id: 'Aku berhenti scrolling saat sadar itu membuatku merasa lebih buruk.' },
    { en: 'I spend time offline with people or activities I enjoy.', id: 'Aku meluangkan waktu offline bersama orang atau kegiatan yang kusukai.' },
    { en: 'I feel in control of how much time I spend on screens.', id: 'Aku merasa memegang kendali atas waktu layarku.' },
  ],
  options: [
    { en: 'Never', id: 'Tidak pernah' },
    { en: 'Rarely', id: 'Jarang' },
    { en: 'Sometimes', id: 'Kadang-kadang' },
    { en: 'Often', id: 'Sering' },
    { en: 'Almost always', id: 'Hampir selalu' },
  ],
  source: { en: 'Lumify digital habits reflection', id: 'Refleksi kebiasaan digital Lumify' },
}

const checks: Record<Kind, CheckDef> = { who5, digital_balance: digital }

const bandTone: Record<Band, { ring: string; chip: string }> = {
  low: { ring: '#B5654F', chip: 'bg-terracotta-soft text-terracotta-dark' },
  fair: { ring: '#C79A3C', chip: 'bg-amber-soft text-amber-deep' },
  good: { ring: '#7C9070', chip: 'bg-sage-soft text-sage-deep' },
}

export function bandLabel(kind: Kind, band: Band): Text {
  if (kind === 'who5')
    return band === 'good'
      ? { en: 'Good wellbeing', id: 'Kesejahteraan baik' }
      : band === 'fair'
        ? { en: 'Lower than usual', id: 'Lebih rendah dari biasanya' }
        : { en: 'Low, reach out', id: 'Rendah, cari dukungan' }
  return band === 'good'
    ? { en: 'Balanced', id: 'Seimbang' }
    : band === 'fair'
      ? { en: 'Somewhat strained', id: 'Agak terkuras' }
      : { en: 'Screen overload', id: 'Kelebihan layar' }
}

function advice(kind: Kind, band: Band): { text: Text; links: { to: string; icon: LucideIcon; label: Text }[] } {
  if (kind === 'who5') {
    if (band === 'good')
      return {
        text: {
          en: 'You are doing well. Keep the habits that help, and check in again in two weeks.',
          id: 'Kamu dalam kondisi baik. Pertahankan kebiasaan yang membantu, dan cek lagi dua minggu lagi.',
        },
        links: [{ to: '/app/user/motivation', icon: ArrowRight, label: { en: 'Daily motivation', id: 'Motivasi harian' } }],
      }
    if (band === 'fair')
      return {
        text: {
          en: 'Your wellbeing seems lower than it could be. A short talk, a breathing break, or a message to someone you trust can help.',
          id: 'Kesejahteraanmu tampak lebih rendah dari seharusnya. Obrolan singkat, jeda bernapas, atau pesan ke orang terpercaya bisa membantu.',
        },
        links: [
          { to: '/app/user/lumify', icon: Mic, label: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' } },
          { to: '/app/user/toolkit', icon: ArrowRight, label: { en: 'Breathing & grounding', id: 'Napas & grounding' } },
          { to: '/app/user/circle', icon: Users, label: { en: 'Circle of Trust', id: 'Lingkar Kepercayaan' } },
        ],
      }
    return {
      text: {
        en: 'This score suggests you may be going through a hard time. You deserve support: please consider talking to a professional or someone you trust. This is not a diagnosis.',
        id: 'Skor ini menunjukkan kamu mungkin sedang melalui masa sulit. Kamu layak mendapat dukungan: pertimbangkan bicara dengan profesional atau orang yang kamu percaya. Ini bukan diagnosis.',
      },
      links: [
        { to: '/app/user/support', icon: ArrowRight, label: { en: 'Professional support', id: 'Bantuan profesional' } },
        { to: '/app/user/circle', icon: Users, label: { en: 'Circle of Trust', id: 'Lingkar Kepercayaan' } },
        { to: '/app/user/sos', icon: LifeBuoy, label: { en: 'SOS help', id: 'Bantuan SOS' } },
      ],
    }
  }
  if (band === 'good')
    return {
      text: {
        en: 'Your screen habits look healthy. Keep protecting your sleep and offline time.',
        id: 'Kebiasaan layarmu tampak sehat. Terus jaga waktu tidur dan waktu offline-mu.',
      },
      links: [{ to: '/app/user/focus', icon: Timer, label: { en: 'Focus & breaks', id: 'Fokus & jeda' } }],
    }
  return {
    text: {
      en: 'Screens may be taking more than they give. Try one focus session with a real break today, and put your phone away 30 minutes before bed.',
      id: 'Layar mungkin mengambil lebih banyak dari yang diberikan. Coba satu sesi fokus dengan jeda sungguhan hari ini, dan jauhkan ponsel 30 menit sebelum tidur.',
    },
    links: [
      { to: '/app/user/focus', icon: Timer, label: { en: 'Start a focus session', id: 'Mulai sesi fokus' } },
      { to: '/app/user/toolkit', icon: ArrowRight, label: { en: 'Breathing & grounding', id: 'Napas & grounding' } },
    ],
  }
}

export default function WellbeingCheckPage() {
  const { t } = useLang()
  const [kind, setKind] = useState<Kind>('who5')
  const history = useRemote<WellbeingCheck[]>('/v1/wellbeing-checks', true)
  return (
    <>
      <PageHeader
        title={t('Wellbeing check', 'Cek kesejahteraan')}
        description={t(
          'Two short check-ins to notice stress early: how you feel, and how your screen habits affect you. About 2 minutes. Not a diagnosis.',
          'Dua check-in singkat untuk menyadari stres lebih awal: perasaanmu, dan dampak kebiasaan layarmu. Sekitar 2 menit. Bukan diagnosis.',
        )}
      />
      <div role="tablist" aria-label={t('Choose a check', 'Pilih cek')} className="mb-5 grid gap-3 sm:grid-cols-2">
        {(Object.values(checks) as CheckDef[]).map((def) => {
          const latest = history.value?.find((c) => c.kind === def.kind)
          const active = kind === def.kind
          return (
            <button
              key={def.kind}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKind(def.kind)}
              className={cn(
                'flex items-center gap-4 rounded-3xl border p-5 text-left transition-all duration-300 ease-lumify',
                active
                  ? 'border-apricot-300 bg-gradient-to-br from-apricot-50 to-surface shadow-soft ring-2 ring-apricot/15'
                  : 'border-line bg-surface shadow-card hover:-translate-y-0.5 hover:border-line-strong',
              )}
            >
              <span
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
                  active ? 'bg-apricot text-white' : 'bg-cream text-brown',
                )}
              >
                <def.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-brown-dark">{t(def.title)}</span>
                <span className="block text-xs text-ink-secondary">
                  {latest
                    ? `${t('Last score', 'Skor terakhir')}: ${latest.score}/100 · ${date(latest.created_at)}`
                    : t('Not taken yet', 'Belum pernah diisi')}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <CheckForm key={kind} def={checks[kind]} onSaved={history.reload} />
        <History def={checks[kind]} remote={history} />
      </div>
    </>
  )
}

function CheckForm({ def, onSaved }: { def: CheckDef; onSaved: () => void }) {
  const { t } = useLang()
  const [answers, setAnswers] = useState<(number | null)[]>(() => def.questions.map(() => null))
  const [result, setResult] = useState<WellbeingCheck | null>(null)
  const action = useAction()
  const done = answers.filter((a) => a !== null).length
  const complete = done === def.questions.length
  const last = def.options.length - 1

  if (result) {
    const tone = bandTone[result.band]
    const next = advice(result.kind, result.band)
    return (
      <Card padding="lg" className="animate-fade-up">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <RadialProgress
            value={result.score}
            size={168}
            tone={tone.ring}
            label={<span className="font-serif text-[44px] leading-none text-brown-dark">{result.score}</span>}
            sublabel={t('out of 100', 'dari 100')}
          />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className={cn('inline-block rounded-full px-3 py-1 text-xs font-semibold', tone.chip)}>
              {t(bandLabel(result.kind, result.band))}
            </span>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">{t(next.text)}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2.5">
          {next.links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300"
            >
              <link.icon className="h-4 w-4 text-apricot-700" aria-hidden="true" />
              {t(link.label)}
            </Link>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
          <p className="text-xs text-ink-muted">{t(def.source)}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setResult(null)
              setAnswers(def.questions.map(() => null))
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Take again', 'Ulangi')}
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card padding="lg">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brown-dark">{t(def.title)}</h2>
        <span className="text-xs font-semibold text-ink-muted tabular">
          {done}/{def.questions.length}
        </span>
      </div>
      <p className="mt-1 text-sm text-ink-secondary">{t(def.intro)}</p>
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-cream-tint px-3.5 py-2.5 text-xs text-ink-secondary">
        <span>
          <span className="font-semibold text-brown-dark tabular">0</span> = {t(def.options[0])}
        </span>
        <span className="text-right">
          <span className="font-semibold text-brown-dark tabular">{last}</span> = {t(def.options[last])}
        </span>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gradient-to-r from-apricot-300 to-apricot transition-all duration-500 ease-lumify"
          style={{ width: `${(done / def.questions.length) * 100}%` }}
        />
      </div>
      <ol className="mt-6 space-y-5">
        {def.questions.map((question, qi) => (
          <li key={question.en}>
            <fieldset>
              <legend className="mb-2.5 text-sm font-medium text-brown-dark">
                <span className="mr-2 text-ink-muted tabular">{qi + 1}.</span>
                {t(question)}
              </legend>
              <div className="flex gap-1.5">
                {def.options.map((option, oi) => {
                  const selected = answers[qi] === oi
                  return (
                    <label
                      key={option.en}
                      title={t(option)}
                      className={cn(
                        'flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold tabular transition-all duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-apricot/40',
                        selected
                          ? 'border-apricot bg-apricot text-white shadow-soft'
                          : 'border-line bg-background text-ink-secondary hover:border-apricot-300 hover:text-brown-dark',
                      )}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        name={`${def.kind}-${qi}`}
                        aria-label={`${oi}: ${t(option)}`}
                        checked={selected}
                        onChange={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                      />
                      {oi}
                    </label>
                  )
                })}
              </div>
              <div className="mt-1.5 flex justify-between gap-3 text-[11px] text-ink-muted">
                <span>{t(def.options[0])}</span>
                <span className="text-right">{t(def.options[last])}</span>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="lg"
          disabled={!complete}
          loading={action.busy}
          onClick={() =>
            void action.run(async () => {
              const saved = await api<WellbeingCheck>('/v1/wellbeing-checks', {
                method: 'POST',
                body: { kind: def.kind, answers },
              })
              setResult(saved)
              onSaved()
            }, '')
          }
        >
          {t('See my result', 'Lihat hasilku')}
        </Button>
        {!complete && (
          <span className="text-xs text-ink-muted">{t('Answer every question to continue.', 'Jawab semua pertanyaan untuk lanjut.')}</span>
        )}
      </div>
      <Feedback error={action.error} />
      <p className="mt-5 text-xs leading-relaxed text-ink-muted">
        {t(def.source)} ·{' '}
        {t('A reflection tool, not a diagnosis. Results are private to you.', 'Alat refleksi, bukan diagnosis. Hasilnya hanya untukmu.')}
      </p>
    </Card>
  )
}

function History({
  def,
  remote,
}: {
  def: CheckDef
  remote: { value?: WellbeingCheck[]; error: string; loading: boolean; reload: () => void }
}) {
  const { t, locale } = useLang()
  const items = (remote.value ?? []).filter((c) => c.kind === def.kind).slice(0, 8).reverse()
  return (
    <Card padding="lg">
      <h2 className="text-lg font-semibold text-brown-dark">{t('Your trend', 'Trenmu')}</h2>
      <p className="mt-1 text-sm text-ink-secondary">
        {t('Your last results for this check. Higher is better.', 'Hasil terakhirmu untuk cek ini. Makin tinggi makin baik.')}
      </p>
      <RemoteState remote={remote} />
      {remote.value && items.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-line-strong bg-cream-tint p-5 text-center text-sm text-ink-secondary">
          {t('Your scores will appear here after your first check.', 'Skormu akan muncul di sini setelah cek pertama.')}
        </p>
      )}
      {items.length > 0 && (
        <>
          <div className="mt-6 flex h-40 items-end gap-2.5" role="img" aria-label={t('Score history', 'Riwayat skor')}>
            {items.map((item) => (
              <div key={item.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[11px] font-semibold text-brown-dark tabular">{item.score}</span>
                <span
                  className="w-full max-w-[38px] rounded-t-xl transition-all duration-700 ease-lumify"
                  style={{ height: `${Math.max(6, item.score)}%`, background: bandTone[item.band].ring }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2.5">
            {items.map((item) => (
              <span key={item.id} className="flex-1 text-center text-[10px] text-ink-muted">
                {new Date(item.created_at).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
              </span>
            ))}
          </div>
          <ul className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-ink-secondary">
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: bandTone.good.ring }} /> {t(bandLabel(def.kind, 'good'))}
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: bandTone.fair.ring }} /> {t(bandLabel(def.kind, 'fair'))}
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: bandTone.low.ring }} /> {t(bandLabel(def.kind, 'low'))}
            </li>
          </ul>
        </>
      )}
    </Card>
  )
}
