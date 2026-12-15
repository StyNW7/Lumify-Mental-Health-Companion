import { useEffect, useRef, useState } from 'react'
import {
  Accessibility,
  Activity,
  ClipboardCheck,
  Smartphone,
  Timer,
  MoonStar,
  Languages,
  ArrowRight,
  AudioLines,
  BatteryCharging,
  BellRing,
  BookOpenText,
  Box,
  Camera,
  Check,
  Contrast,
  Download,
  Eye,
  Hand,
  HandHeart,
  HeartHandshake,
  LifeBuoy,
  LockKeyhole,
  MessageCircle,
  Mic,
  NotebookPen,
  PhoneCall,
  Plus,
  Scale,
  ScanHeart,
  Shield,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Trash2,
  TrendingUp,
  Type,
  UserRoundCheck,
  Users,
  Vibrate,
  Volume2,
  Wind,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { ButtonLink } from '../ui/Button'
import { Reveal, SectionHeading } from '../ui/Brand'
import { LumifyBear } from '../ui/LumifyBear'
import type { BearPose } from '../ui/LumifyBear'
import { AlertCard } from '../ui/Feedback'
import { usePreferences } from '../../context/PreferencesContext'
import { prefersReducedMotion, scrollToY } from '../../lib/smoothScroll'
import { useSectionProgress } from './motion'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

/* Sticky navbar is 72px; keep anchored headings clear of it. */
const anchor = 'scroll-mt-[72px]'

type Availability = 'app' | 'companion' | 'roadmap'

const availabilityLabel: Record<Availability, Text> = {
  app: { en: 'In the app', id: 'Di aplikasi' },
  companion: { en: 'Companion', id: 'Companion' },
  roadmap: { en: 'Roadmap', id: 'Rencana' },
}

function AvailabilityTag({ value, tone = 'light' }: { value: Availability; tone?: 'light' | 'dark' }) {
  const { t } = useLang()
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
        tone === 'dark'
          ? value === 'app'
            ? 'bg-sage/30 text-[#d5e4cb]'
            : value === 'companion'
              ? 'bg-apricot/25 text-custard'
              : 'bg-cream/10 text-cream/60'
          : value === 'app'
            ? 'bg-sage-soft text-sage-deep'
            : value === 'companion'
              ? 'bg-apricot-50 text-apricot-700'
              : 'bg-muted text-ink-muted',
      )}
    >
      {t(availabilityLabel[value])}
    </span>
  )
}

/* ------------------------- Framework: Detect · Support · Grow ------------------------ */

interface Stage {
  key: 'detect' | 'support' | 'grow'
  label: 'Detect' | 'Support' | 'Grow'
  promise: Text
  copy: Text
  icon: LucideIcon
  pose: BearPose
  accent: string
  soft: string
  bar: string
  features: { icon: LucideIcon; title: Text; copy: Text; availability: Availability }[]
  outcomes: Text[]
}

const stages: Stage[] = [
  {
    key: 'detect',
    label: 'Detect',
    promise: { en: 'Recognise how you feel', id: 'Kenali perasaanmu' },
    copy: {
      en: 'Stress hides behind busy screens. Lumify helps you notice it early, in two minutes.',
      id: 'Stres sering tersembunyi di balik layar yang sibuk. Lumify membantumu menyadarinya lebih awal, dalam dua menit.',
    },
    icon: ScanHeart,
    pose: 'thinking',
    accent: 'text-brown-600',
    soft: 'from-cream via-surface to-surface border-brown-200/70',
    bar: 'bg-brown',
    features: [
      { icon: TrendingUp, title: { en: 'Mood check-in', id: 'Check-in mood' }, copy: { en: 'Name today in one tap.', id: 'Beri nama harimu dalam satu ketukan.' }, availability: 'app' },
      { icon: ClipboardCheck, title: { en: 'WHO-5 wellbeing check', id: 'Cek kesejahteraan WHO-5' }, copy: { en: 'Five questions, a clear score.', id: 'Lima pertanyaan, skor yang jelas.' }, availability: 'app' },
      { icon: Smartphone, title: { en: 'Digital balance check', id: 'Cek keseimbangan digital' }, copy: { en: 'How your screen habits affect you.', id: 'Dampak kebiasaan layarmu padamu.' }, availability: 'app' },
      { icon: NotebookPen, title: { en: 'Private journal', id: 'Jurnal pribadi' }, copy: { en: 'Notes only you can read.', id: 'Catatan yang hanya bisa kamu baca.' }, availability: 'app' },
    ],
    outcomes: [
      { en: 'Your emotions feel validated', id: 'Emosimu terasa diakui' },
      { en: 'You notice stress early', id: 'Kamu sadar stres lebih awal' },
    ],
  },
  {
    key: 'support',
    label: 'Support',
    promise: { en: 'Right there with you', id: 'Selalu menemanimu' },
    copy: {
      en: 'Hard moments come at work and late at night. Lumify helps right away.',
      id: 'Momen berat datang saat bekerja maupun larut malam. Lumify langsung membantu.',
    },
    icon: HeartHandshake,
    pose: 'love',
    accent: 'text-apricot-700',
    soft: 'from-apricot-50 via-surface to-surface border-apricot-200/70',
    bar: 'bg-apricot',
    features: [
      { icon: AudioLines, title: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' }, copy: { en: 'A calm voice or text chat, anytime.', id: 'Obrolan suara atau teks yang tenang, kapan saja.' }, availability: 'app' },
      { icon: Timer, title: { en: 'Focus & mindful breaks', id: 'Fokus & jeda sadar' }, copy: { en: 'Deep work, then a real rest.', id: 'Kerja fokus, lalu istirahat sungguhan.' }, availability: 'app' },
      { icon: Wind, title: { en: 'Grounding & breathing', id: 'Grounding & pernapasan' }, copy: { en: '5-4-3-2-1 and breathing, in one tap.', id: '5-4-3-2-1 dan pernapasan, satu ketukan.' }, availability: 'app' },
      { icon: Vibrate, title: { en: 'Haptic hug & soft light', id: 'Pelukan haptik & cahaya lembut' }, copy: { en: 'A soothing pulse when you hold it.', id: 'Getaran menenangkan saat kamu memeluknya.' }, availability: 'companion' },
    ],
    outcomes: [
      { en: 'Someone to talk to', id: 'Ada teman bicara' },
      { en: 'Calmer, more focused days', id: 'Hari lebih tenang dan fokus' },
    ],
  },
  {
    key: 'grow',
    label: 'Grow',
    promise: { en: 'Stronger, over time', id: 'Makin kuat dari waktu ke waktu' },
    copy: {
      en: 'See your patterns, build healthier digital habits, and reach real people when needed.',
      id: 'Pahami polamu, bangun kebiasaan digital yang sehat, dan jangkau orang nyata saat dibutuhkan.',
    },
    icon: Sprout,
    pose: 'reading',
    accent: 'text-sage-deep',
    soft: 'from-sage-soft via-surface to-surface border-sage/25',
    bar: 'bg-sage',
    features: [
      { icon: Activity, title: { en: 'Weekly insights', id: 'Wawasan mingguan' }, copy: { en: 'Your trends and one next step.', id: 'Trenmu dan satu langkah berikutnya.' }, availability: 'app' },
      { icon: BookOpenText, title: { en: 'Mindfulness content', id: 'Konten mindfulness' }, copy: { en: 'Short guides, when you are ready.', id: 'Panduan singkat, saat kamu siap.' }, availability: 'app' },
      { icon: Stethoscope, title: { en: 'Professional support', id: 'Bantuan profesional' }, copy: { en: 'A path to psychologists and counsellors.', id: 'Jalan menuju psikolog dan konselor.' }, availability: 'app' },
      { icon: Users, title: { en: 'Circle of Trust', id: 'Lingkar Kepercayaan' }, copy: { en: 'People you trust, on your terms.', id: 'Orang yang kamu percaya, sesuai aturanmu.' }, availability: 'app' },
    ],
    outcomes: [
      { en: 'Self-aware and mindful', id: 'Lebih sadar diri' },
      { en: 'Healthier screen habits', id: 'Kebiasaan layar lebih sehat' },
      { en: 'Resilient for the long term', id: 'Tangguh jangka panjang' },
    ],
  },
]

function useStickyStory() {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px) and (min-height: 700px)')
    const update = () => setEnabled(query.matches && !prefersReducedMotion())
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return enabled
}

export function FrameworkSection() {
  const { t } = useLang()
  const track = useRef<HTMLDivElement>(null)
  const sticky = useStickyStory()
  const progress = useSectionProgress(track)
  const [manual, setManual] = useState(0)
  const active = sticky ? Math.min(stages.length - 1, Math.floor(progress * stages.length)) : manual
  const stage = stages[active]

  const select = (index: number) => {
    if (sticky && track.current) {
      const top = track.current.getBoundingClientRect().top + window.scrollY
      const travel = track.current.offsetHeight - window.innerHeight
      scrollToY(top + travel * ((index + 0.5) / stages.length))
    } else setManual(index)
  }

  return (
    <section id="framework" className={cn(anchor, 'relative overflow-x-clip bg-cream/60')}>
      <div ref={track} className={sticky ? 'h-[300vh]' : undefined}>
        <div
          className={cn(
            sticky
              ? 'sticky top-[72px] flex h-[calc(100vh-72px)] items-center overflow-hidden'
              : 'py-20 lg:py-28',
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-40 top-1/4 h-[480px] w-[480px] rounded-full blur-3xl transition-colors duration-700',
              active === 0 ? 'bg-cream/70' : active === 1 ? 'bg-apricot-100/80' : 'bg-sage-soft',
            )}
          />
          <div className="container-lumify relative w-full">
            <div className="grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
              <div>
                <SectionHeading
                  eyebrow={t('The Lumify framework', 'Kerangka Lumify')}
                  title={
                    <>
                      <span className="text-brown-600">Detect.</span>{' '}
                      <span className="text-apricot-700">Support.</span>{' '}
                      <span className="text-sage-deep">Grow.</span>
                    </>
                  }
                  description={t('Notice early. Stay close in hard moments. Build strength that lasts.', 'Sadari lebih awal. Didampingi di saat sulit. Bangun kekuatan yang bertahan.')}
                />

                <div role="tablist" aria-label={t('Lumify framework stages', 'Tahapan kerangka Lumify')} className="mt-9 space-y-2.5">
                  {stages.map((item, index) => {
                    const isActive = index === active
                    const fill = sticky
                      ? Math.min(1, Math.max(0, progress * stages.length - index))
                      : isActive
                        ? 1
                        : 0
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        id={`stage-tab-${item.key}`}
                        aria-selected={isActive}
                        aria-controls="stage-panel"
                        onClick={() => select(index)}
                        className={cn(
                          'group relative w-full overflow-hidden rounded-2xl border px-5 py-4 text-left transition-all duration-300 ease-lumify',
                          isActive
                            ? 'border-line-strong bg-surface shadow-soft'
                            : 'border-transparent hover:border-line hover:bg-surface/60',
                        )}
                      >
                        <span className="flex items-center gap-4">
                          <span
                            className={cn(
                              'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all duration-300',
                              isActive ? `${item.bar} text-white shadow-soft` : 'bg-surface text-brown-soft shadow-inset',
                            )}
                          >
                            <item.icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <span className="text-xs font-semibold text-ink-muted tabular">0{index + 1}</span>
                              <span className={cn('text-lg font-semibold', isActive ? item.accent : 'text-brown-dark')}>
                                {item.label}
                              </span>
                            </span>
                            <span className="block text-sm text-ink-secondary">{t(item.promise)}</span>
                          </span>
                        </span>
                        <span className="absolute inset-x-5 bottom-0 h-[3px] overflow-hidden rounded-full bg-line/60" aria-hidden="true">
                          <span
                            className={cn('block h-full origin-left rounded-full transition-transform duration-150', item.bar)}
                            style={{ transform: `scaleX(${fill})` }}
                          />
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div
                id="stage-panel"
                role="tabpanel"
                aria-labelledby={`stage-tab-${stage.key}`}
                aria-live="polite"
              >
                <div
                  key={stage.key}
                  className={cn(
                    'relative animate-fade-up overflow-hidden rounded-[32px] border bg-gradient-to-br p-6 shadow-lift sm:p-8',
                    stage.soft,
                  )}
                >
                  <LumifyBear
                    pose={stage.pose}
                    className="absolute -right-2 -top-2 w-24 opacity-90 sm:w-28"
                  />
                  <p className={cn('text-xs font-semibold uppercase tracking-eyebrow', stage.accent)}>
                    Lumify {stage.label}
                  </p>
                  <h3 className="mt-2 max-w-[75%] heading-serif text-[28px] leading-tight sm:text-[34px]">
                    {t(stage.promise)}
                  </h3>
                  <p className="mt-3 max-w-[85%] text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                    {t(stage.copy)}
                  </p>

                  <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                    {stage.features.map((feature, index) => (
                      <li
                        key={feature.title.en}
                        className="animate-fade-up rounded-2xl border border-line/80 bg-surface/90 p-4 shadow-card"
                        style={{ animationDelay: `${80 + index * 60}ms` }}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <feature.icon className={cn('h-5 w-5', stage.accent)} aria-hidden="true" />
                          <AvailabilityTag value={feature.availability} />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-brown-dark">{t(feature.title)}</p>
                        <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">{t(feature.copy)}</p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line/70 pt-5">
                    <span className="text-xs font-semibold text-ink-muted">{t('How it feels:', 'Yang kamu rasakan:')}</span>
                    {stage.outcomes.map((outcome) => (
                      <span
                        key={outcome.en}
                        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-medium text-brown shadow-card"
                      >
                        <Check className={cn('h-3.5 w-3.5', stage.accent)} aria-hidden="true" />
                        {t(outcome)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------- User journey ------------------------------- */

const journey: { icon: LucideIcon; title: Text; copy: Text; tone: string }[] = [
  {
    icon: HandHeart,
    title: { en: 'You check in, talk, or hug', id: 'Kamu check-in, bercerita, atau memeluk' },
    copy: { en: 'Open the app or hold the Companion. No script needed.', id: 'Buka aplikasi atau peluk Companion. Tanpa naskah.' },
    tone: 'from-apricot-400 to-apricot',
  },
  {
    icon: ScanHeart,
    title: { en: 'Lumify Detect', id: 'Lumify Detect' },
    copy: { en: 'Mood, WHO-5 and screen habits show how you are.', id: 'Mood, WHO-5, dan kebiasaan layar menunjukkan kondisimu.' },
    tone: 'from-brown-400 to-brown-600',
  },
  {
    icon: HeartHandshake,
    title: { en: 'Lumify Support', id: 'Lumify Support' },
    copy: { en: 'A warm reply, breathing, or a focus break, right away.', id: 'Balasan hangat, latihan napas, atau jeda fokus, saat itu juga.' },
    tone: 'from-apricot-400 to-apricot',
  },
  {
    icon: Sprout,
    title: { en: 'Lumify Grow', id: 'Lumify Grow' },
    copy: { en: 'Weekly insights turn patterns into small habits.', id: 'Wawasan mingguan mengubah pola menjadi kebiasaan kecil.' },
    tone: 'from-[#9DB38F] to-sage',
  },
  {
    icon: LifeBuoy,
    title: { en: 'When you need more', id: 'Saat butuh lebih' },
    copy: { en: 'If it is too heavy for an app, Lumify says so.', id: 'Jika terlalu berat untuk aplikasi, Lumify akan bilang.' },
    tone: 'from-terracotta/80 to-terracotta',
  },
  {
    icon: Users,
    title: { en: 'Real people', id: 'Orang nyata' },
    copy: { en: 'Your Circle of Trust or a professional.', id: 'Lingkar Kepercayaanmu atau tenaga profesional.' },
    tone: 'from-brown-400 to-brown-600',
  },
]

export function JourneySection() {
  const { t } = useLang()
  return (
    <section id="how-it-works" className={cn(anchor, 'relative overflow-hidden py-20 lg:py-28')}>
      <div className="container-lumify">
        <div className="flex flex-col items-center gap-6 text-center">
          <Reveal>
            <LumifyBear pose="walking" className="mx-auto w-20 sm:w-24" />
          </Reveal>
          <Reveal delay={60}>
            <SectionHeading
              align="center"
              eyebrow={t('How Lumify works', 'Cara kerja Lumify')}
              title={t('From a first check-in to the right help.', 'Dari check-in pertama hingga bantuan yang tepat.')}
              description={t('Six simple steps, at your own pace.', 'Enam langkah sederhana, sesuai ritmemu.')}
            />
          </Reveal>
        </div>

        <ol className="relative mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          <span
            aria-hidden="true"
            className="absolute left-[16%] right-[16%] top-7 hidden border-t-2 border-dashed border-apricot-300/70 lg:block"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-[calc(50%-1.75rem)] left-[16%] right-[16%] hidden border-t-2 border-dashed border-apricot-300/70 lg:block"
          />
          {journey.map((step, index) => (
            <Reveal as="li" key={step.title.en} delay={index * 80} className="relative">
              <div className="group flex h-full flex-col items-center text-center">
                <span
                  className={cn(
                    'relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-soft ring-8 ring-background transition-transform duration-500 ease-lumify group-hover:-translate-y-1 group-hover:rotate-[-4deg]',
                    step.tone,
                  )}
                >
                  <step.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-5 flex h-full w-full flex-col items-center rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify group-hover:-translate-y-1 group-hover:shadow-lift">
                  <span className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">
                    {t('Step', 'Langkah')} {index + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-brown-dark">{t(step.title)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{t(step.copy)}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>

        <Reveal delay={200}>
          <p className="mx-auto mt-10 flex w-fit max-w-full items-start gap-2 rounded-2xl border border-sage/20 bg-sage-soft/80 px-4 py-3 text-sm leading-relaxed text-sage-deep">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('Raw audio storage is off by default and stays off unless you turn it on.', 'Penyimpanan audio mentah nonaktif secara bawaan dan tetap nonaktif kecuali kamu menyalakannya.')}
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/* --------------------------------- Ecosystem -------------------------------- */

const hotspots: { icon: LucideIcon; label: Text; copy: Text; pos: string }[] = [
  { icon: Mic, label: { en: 'Omnidirectional microphone', id: 'Mikrofon omnidireksional' }, copy: { en: 'Hears you from any side.', id: 'Mendengarmu dari segala arah.' }, pos: 'left-[47%] top-[16%]' },
  { icon: Camera, label: { en: 'Sensor camera', id: 'Kamera sensor' }, copy: { en: 'In the nose, with a privacy shutter.', id: 'Di hidung, dengan penutup privasi.' }, pos: 'left-[44%] top-[24%]' },
  { icon: Hand, label: { en: 'Haptic vibrator', id: 'Penggetar haptik' }, copy: { en: 'A calming pulse in the paw.', id: 'Getaran menenangkan di tangan.' }, pos: 'left-[9%] top-[36%]' },
  { icon: Volume2, label: { en: 'Mini speaker', id: 'Speaker mini' }, copy: { en: 'A warm, calm voice.', id: 'Suara yang hangat dan tenang.' }, pos: 'left-[56%] top-[46%]' },
  { icon: Box, label: { en: 'IoT box', id: 'Kotak IoT' }, copy: { en: 'The brain, tucked safely inside.', id: 'Otaknya, tersimpan aman di dalam.' }, pos: 'left-[42%] top-[60%]' },
  { icon: BatteryCharging, label: { en: 'Battery', id: 'Baterai' }, copy: { en: 'Lasts through the night.', id: 'Tahan sepanjang malam.' }, pos: 'left-[30%] top-[78%]' },
]

const appFeatures: Text[] = [
  { en: 'Mood check-in', id: 'Check-in mood' },
  { en: 'WHO-5 check', id: 'Cek WHO-5' },
  { en: 'Focus & breaks', id: 'Fokus & jeda' },
  { en: 'Journaling', id: 'Jurnal' },
  { en: 'Grounding', id: 'Grounding' },
  { en: 'Professional support', id: 'Bantuan profesional' },
  { en: 'and more', id: 'dan lainnya' },
]

export function EcosystemSection() {
  const [spot, setSpot] = useState(0)
  const { t } = useLang()
  return (
    <section
      id="ecosystem"
      className={cn(
        anchor,
        'mesh-deep grain relative overflow-hidden bg-gradient-to-b from-brown-700 to-brown-900 py-20 text-cream lg:py-28',
      )}
    >
      <div className="container-lumify relative">
        <Reveal>
          <SectionHeading
            tone="light"
            align="center"
            eyebrow={t('The Lumify ecosystem', 'Ekosistem Lumify')}
            title={t('Not just a plush. A friend that is there for you.', 'Bukan sekadar boneka. Teman yang selalu ada untukmu.')}
            description={t('A Companion you can hug and talk to, and an app for any device. Together or on their own.', 'Companion yang bisa dipeluk dan diajak bicara, serta aplikasi untuk semua perangkat. Bersama atau terpisah.')}
          />
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Reveal>
            <article className="h-full rounded-[32px] border border-cream/15 bg-cream/[0.06] p-5 backdrop-blur-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-custard">Lumify Companion</p>
                <span className="rounded-full border border-cream/20 px-2.5 py-1 text-[11px] text-cream/70">
                  {t('Prototype · product concept', 'Prototipe · konsep produk')}
                </span>
              </div>
              <h3 className="mt-3 font-serif text-[28px] leading-tight text-cream sm:text-[32px]">
                {t('Huggable, voice-first, screen-free.', 'Bisa dipeluk, mengutamakan suara, tanpa layar.')}
              </h3>

              <div className="mt-6 grid gap-5 sm:grid-cols-[1fr_0.9fr] sm:items-center">
                <div className="relative mx-auto aspect-[540/657] w-full max-w-[280px] rounded-[28px] bg-gradient-to-b from-cream-tint to-apricot-100 p-4 shadow-float dark:to-[#F3E3CE]">
                  <LumifyBear pose="welcome" className="h-full w-full" />
                  {hotspots.map((item, index) => (
                    <button
                      key={item.label.en}
                      type="button"
                      onClick={() => setSpot(index)}
                      onMouseEnter={() => setSpot(index)}
                      onFocus={() => setSpot(index)}
                      aria-label={t(item.label)}
                      aria-pressed={spot === index}
                      className={cn('absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full', item.pos)}
                    >
                      <span
                        className={cn(
                          'absolute inset-0 rounded-full',
                          spot === index ? 'animate-ring-out bg-apricot/60' : 'bg-transparent',
                        )}
                        aria-hidden="true"
                      />
                      <span
                        className={cn(
                          'relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold shadow-lift transition-all duration-300',
                          spot === index ? 'scale-110 bg-apricot text-white' : 'bg-brown-dark text-cream',
                        )}
                      >
                        {index + 1}
                      </span>
                    </button>
                  ))}
                </div>

                <ol className="space-y-1.5">
                  {hotspots.map((item, index) => (
                    <li key={item.label.en}>
                      <button
                        type="button"
                        onClick={() => setSpot(index)}
                        onMouseEnter={() => setSpot(index)}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-2xl px-3 py-2 text-left transition-all duration-300 ease-lumify',
                          spot === index ? 'bg-cream/[0.12]' : 'hover:bg-cream/[0.06]',
                        )}
                      >
                        <item.icon
                          className={cn('mt-0.5 h-4 w-4 shrink-0', spot === index ? 'text-custard' : 'text-cream/60')}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className={cn('block text-sm font-semibold', spot === index ? 'text-cream' : 'text-cream/80')}>
                            {t(item.label)}
                          </span>
                          <span
                            className={cn(
                              'grid text-xs leading-relaxed text-cream/65 transition-all duration-300',
                              spot === index ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                            )}
                          >
                            <span className="overflow-hidden">{t(item.copy)}</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          </Reveal>

          <Reveal delay={100}>
            <article className="flex h-full flex-col rounded-[32px] border border-cream/15 bg-cream/[0.06] p-5 backdrop-blur-sm sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-custard">{t('Lumify App · web & mobile', 'Aplikasi Lumify · web & mobile')}</p>
              <h3 className="mt-3 font-serif text-[28px] leading-tight text-cream sm:text-[32px]">
                {t('Your private space, wherever you are.', 'Ruang pribadimu, di mana pun kamu berada.')}
              </h3>

              <div className="surface-app mt-6 overflow-hidden rounded-3xl border border-cream/15 bg-background text-ink shadow-float">
                <div className="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-terracotta/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-sage/60" />
                  <span className="ml-3 truncate rounded-md bg-muted px-2 py-0.5 text-[10px] text-ink-muted">
                    {t('lumify · your space', 'lumify · ruangmu')}
                  </span>
                </div>
                <div className="grid gap-3 p-4 sm:grid-cols-[1.2fr_1fr]">
                  <div className="rounded-2xl border border-line bg-surface p-4">
                    <p className="text-[11px] font-medium text-ink-muted">{t('Good evening', 'Selamat malam')}</p>
                    <p className="mt-1 text-sm font-semibold text-brown-dark">{t('How does your heart feel today?', 'Bagaimana perasaanmu hari ini?')}</p>
                    <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden="true">
                      {(['happy', 'cute', 'neutral', 'surprised', 'sad'] as BearPose[]).map((pose, i) => (
                        <span
                          key={pose}
                          className={cn(
                            'flex aspect-square items-center justify-center rounded-xl border p-1',
                            i === 0 ? 'border-apricot-300 bg-apricot-50' : 'border-line bg-background',
                          )}
                        >
                          <LumifyBear pose={pose} className="w-full" />
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-apricot-200 bg-apricot-50 p-3.5">
                      <Sparkles className="h-4 w-4 text-apricot-600" aria-hidden="true" />
                      <p className="mt-1.5 text-[12px] font-medium leading-snug text-brown-dark">
                        {t('Your feelings are valid, whatever they are today.', 'Perasaanmu valid, apa pun itu hari ini.')}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-brown-200 bg-cream p-3.5">
                      <Wind className="h-4 w-4 text-brown-600" aria-hidden="true" />
                      <p className="mt-1.5 text-[12px] font-medium leading-snug text-brown-dark">
                        {t('Grounding 5-4-3-2-1 · 3 min', 'Grounding 5-4-3-2-1 · 3 mnt')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <ul className="mt-6 flex flex-wrap gap-2">
                {appFeatures.map((feature, index) => (
                  <li
                    key={feature.en}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-xs font-semibold',
                      index % 2 === 0 ? 'bg-cream/15 text-cream' : 'bg-apricot/25 text-custard',
                    )}
                  >
                    {t(feature)}
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-6 text-sm leading-relaxed text-cream/70">
                {t('No Companion? The app works fully on its own.', 'Belum punya Companion? Aplikasinya berfungsi penuh dengan sendirinya.')}
              </p>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------- Features --------------------------------- */

type Audience = 'you' | 'guardian'

const features: Record<Audience, { icon: LucideIcon; title: Text; copy: Text; stage?: Stage['label'] }[]> = {
  you: [
    { icon: TrendingUp, title: { en: 'Mood check-in & patterns', id: 'Check-in mood & pola' }, copy: { en: 'Patterns from your check-ins. Never a diagnosis.', id: 'Pola dari check-in-mu. Bukan diagnosis.' }, stage: 'Detect' },
    { icon: ClipboardCheck, title: { en: 'Wellbeing & digital balance checks', id: 'Cek kesejahteraan & keseimbangan digital' }, copy: { en: 'WHO-5 and screen-habit scores over time.', id: 'Skor WHO-5 dan kebiasaan layar dari waktu ke waktu.' }, stage: 'Detect' },
    { icon: Mic, title: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' }, copy: { en: 'Voice or text, in English or Bahasa Indonesia.', id: 'Suara atau teks, dalam Bahasa Indonesia atau Inggris.' }, stage: 'Support' },
    { icon: Timer, title: { en: 'Focus & mindful breaks', id: 'Fokus & jeda sadar' }, copy: { en: 'Work in focused blocks, rest without a screen.', id: 'Kerja dalam blok fokus, istirahat tanpa layar.' }, stage: 'Support' },
    { icon: Users, title: { en: 'Circle of Trust', id: 'Lingkar Kepercayaan' }, copy: { en: 'People you trust, on your terms.', id: 'Orang yang kamu percaya, sesuai aturanmu.' }, stage: 'Grow' },
    { icon: Stethoscope, title: { en: 'Professional support', id: 'Bantuan profesional' }, copy: { en: 'Reviewed help from trained people.', id: 'Bantuan terverifikasi dari tenaga terlatih.' }, stage: 'Grow' },
  ],
  guardian: [
    { icon: Activity, title: { en: 'Wellbeing pulse', id: 'Denyut kesejahteraan' }, copy: { en: 'How the week went, without any conversation.', id: 'Gambaran minggu ini, tanpa isi percakapan.' } },
    { icon: TrendingUp, title: { en: 'Mood trends', id: 'Tren mood' }, copy: { en: 'Shared only with consent.', id: 'Dibagikan hanya dengan izin.' } },
    { icon: BellRing, title: { en: 'Safety alerts', id: 'Peringatan keamanan' }, copy: { en: 'A clear signal, with next steps.', id: 'Sinyal jelas, dengan langkah berikutnya.' } },
    { icon: MessageCircle, title: { en: 'Reach out', id: 'Menyapa' }, copy: { en: 'A gentle way to start the talk.', id: 'Cara lembut memulai obrolan.' } },
    { icon: BookOpenText, title: { en: 'Parent coach', id: 'Panduan pendamping' }, copy: { en: 'Short guides on listening well.', id: 'Panduan singkat cara mendengar dengan baik.' } },
    { icon: LockKeyhole, title: { en: 'Consent first', id: 'Izin lebih dulu' }, copy: { en: 'They decide, and can revoke anytime.', id: 'Mereka yang memutuskan, dan bisa mencabut kapan saja.' } },
  ],
}

const stageChip: Record<Stage['label'], string> = {
  Detect: 'bg-cream text-brown-700',
  Support: 'bg-apricot-50 text-apricot-700',
  Grow: 'bg-sage-soft text-sage-deep',
}

const audiences: { key: Audience; label: Text; short: Text }[] = [
  { key: 'you', label: { en: 'For you', id: 'Untukmu' }, short: { en: 'For you', id: 'Untukmu' } },
  { key: 'guardian', label: { en: 'For parents & guardians', id: 'Untuk orang tua & pendamping' }, short: { en: 'For guardians', id: 'Pendamping' } },
]

export function FeaturesSection() {
  const [audience, setAudience] = useState<Audience>('you')
  const { t } = useLang()

  return (
    <section id="features" className={cn(anchor, 'py-20 lg:py-28')}>
      <div className="container-lumify">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow={t('Features', 'Fitur')}
            title={t('Everything you need. Nothing you don’t.', 'Semua yang kamu butuhkan. Tanpa yang tidak perlu.')}
            description={t('One for the person feeling it, one for the person helping.', 'Untuk yang merasakannya, dan untuk yang mendampingi.')}
          />
        </Reveal>

        <Reveal delay={80}>
          <div
            role="tablist"
            aria-label={t('Choose who the features are for', 'Pilih untuk siapa fiturnya')}
            className="mx-auto mt-10 flex w-fit max-w-full rounded-2xl border border-line bg-muted p-1.5 shadow-inset"
          >
            {audiences.map((item) => {
              const active = item.key === audience
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  id={`tab-${item.key}`}
                  aria-selected={active}
                  aria-controls="features-panel"
                  onClick={() => setAudience(item.key)}
                  className={cn(
                    'whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 ease-lumify sm:px-6',
                    active ? 'bg-surface text-brown-dark shadow-soft' : 'text-ink-secondary hover:text-brown-dark',
                  )}
                >
                  <span className="sm:hidden">{t(item.short)}</span>
                  <span className="hidden sm:inline">{t(item.label)}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        <div id="features-panel" role="tabpanel" aria-labelledby={`tab-${audience}`} className="mt-10">
          <ul key={audience} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {features[audience].map((feature, index) => (
              <li key={feature.title.en} className="animate-fade-up" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="sheen group flex h-full items-start gap-4 rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:border-apricot-200 hover:shadow-lift">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset transition-all duration-300 ease-lumify group-hover:from-apricot-400 group-hover:to-apricot group-hover:text-white group-hover:shadow-apricot-glow">
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-brown-dark">{t(feature.title)}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{t(feature.copy)}</p>
                    {feature.stage ? (
                      <span className={cn('mt-3 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold', stageChip[feature.stage])}>
                        {feature.stage}
                      </span>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div
            key={`${audience}-note`}
            className="grain relative mt-6 flex animate-fade-up flex-col items-center gap-5 overflow-hidden rounded-[32px] border border-apricot/25 bg-gradient-to-br from-apricot-100 via-apricot-50 to-cream px-6 py-8 text-center sm:flex-row sm:px-10 sm:text-left"
            style={{ animationDelay: '300ms' }}
          >
            <LumifyBear pose={audience === 'you' ? 'excited' : 'reading'} className="w-20 shrink-0 sm:w-24" />
            <div className="min-w-0">
              <p className="heading-serif text-[24px] leading-snug sm:text-[30px]">
                {audience === 'you'
                  ? t('Your feelings. Your space. Your choice.', 'Perasaanmu. Ruangmu. Pilihanmu.')
                  : t('Share the risk, not the private story.', 'Bagikan sinyal risikonya, bukan cerita pribadinya.')}
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                {audience === 'you'
                  ? t('Lumify never shares your conversations unless you decide to.', 'Lumify tidak pernah membagikan percakapanmu kecuali kamu memutuskannya.')
                  : t('Guardians see patterns and safety signals. Conversations stay private.', 'Pendamping melihat pola dan sinyal keselamatan. Percakapan tetap privat.')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ Inclusive design ----------------------------- */

const inclusive: { icon: LucideIcon; title: Text; copy: Text; availability: Availability }[] = [
  { icon: AudioLines, title: { en: 'Audio & speech mode', id: 'Mode audio & suara' }, copy: { en: 'Talk and listen, no screen needed.', id: 'Bicara dan dengarkan, tanpa perlu layar.' }, availability: 'app' },
  { icon: Eye, title: { en: 'Low vision & colour-blind friendly', id: 'Ramah low vision & buta warna' }, copy: { en: 'Larger text and high contrast.', id: 'Teks lebih besar dan kontras tinggi.' }, availability: 'app' },
  { icon: MoonStar, title: { en: 'Dark mode', id: 'Mode gelap' }, copy: { en: 'Gentle on the eyes at night.', id: 'Nyaman di mata saat malam.' }, availability: 'app' },
  { icon: Languages, title: { en: 'Two languages', id: 'Dua bahasa' }, copy: { en: 'Bahasa Indonesia and English.', id: 'Bahasa Indonesia dan Inggris.' }, availability: 'app' },
  { icon: Vibrate, title: { en: 'Haptic feedback', id: 'Umpan balik haptik' }, copy: { en: 'Feel being heard, through gentle vibration.', id: 'Rasakan didengar, lewat getaran lembut.' }, availability: 'companion' },
  { icon: Accessibility, title: { en: 'Calm by default', id: 'Tenang secara bawaan' }, copy: { en: 'Reduced motion and a quiet, simple layout.', id: 'Gerak minimal dan tata letak yang sederhana.' }, availability: 'app' },
]

export function InclusiveSection() {
  const { textSize, highContrast, reducedMotion, setTextSize, setHighContrast, setReducedMotion } =
    usePreferences()
  const { t } = useLang()
  const toggles: { icon: LucideIcon; label: string; on: boolean; set: (v: boolean) => void }[] = [
    { icon: Type, label: t('Larger text', 'Teks lebih besar'), on: textSize === 'large', set: (v) => setTextSize(v ? 'large' : 'default') },
    { icon: Contrast, label: t('High contrast', 'Kontras tinggi'), on: highContrast, set: setHighContrast },
    { icon: Sparkles, label: t('Reduce motion', 'Kurangi gerakan'), on: reducedMotion, set: setReducedMotion },
  ]

  return (
    <section id="accessibility" className={cn(anchor, 'relative overflow-hidden bg-cream/60 py-20 lg:py-28')}>
      <div className="container-lumify">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
          <div>
            <Reveal>
              <SectionHeading
                eyebrow={t('Inclusive by design', 'Inklusif sejak awal')}
                title={t('Built for everyone.', 'Dibuat untuk semua.')}
                description={t('Including people who are blind, low-vision or deaf.', 'Termasuk teman tunanetra, low vision, maupun tunarungu.')}
              />
            </Reveal>

            <Reveal delay={100}>
              <div className="mt-9 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
                <p className="text-sm font-semibold text-brown-dark">{t('Try it on this page', 'Coba di halaman ini')}</p>
                <p className="mt-1 text-[13px] text-ink-secondary">{t('Saved on this device.', 'Tersimpan di perangkat ini.')}</p>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3">
                  {toggles.map((toggle) => (
                    <li key={toggle.label}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={toggle.on}
                        onClick={() => toggle.set(!toggle.on)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left text-sm font-medium transition-all duration-200 ease-lumify',
                          toggle.on
                            ? 'border-brown-300 bg-cream text-brown-800'
                            : 'border-line bg-background text-brown hover:border-line-strong',
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <toggle.icon className="h-4 w-4" aria-hidden="true" />
                          {toggle.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
                            toggle.on ? 'bg-brown' : 'bg-line-strong',
                          )}
                        >
                          <span
                            className={cn(
                              'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200',
                              toggle.on ? 'translate-x-[18px]' : 'translate-x-0.5',
                            )}
                          />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2">
            {inclusive.map((item, index) => (
              <Reveal as="li" key={item.title.en} delay={index * 80}>
                <div className="group h-full rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:border-brown-200 hover:shadow-lift">
                  <span className="flex items-start justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown-600 transition-all duration-300 group-hover:bg-brown group-hover:text-surface group-hover:shadow-brown-glow">
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <AvailabilityTag value={item.availability} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-brown-dark">{t(item.title)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{t(item.copy)}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------- Safety ---------------------------------- */

const limits: { icon: LucideIcon; title: Text; copy: Text }[] = [
  { icon: Scale, title: { en: 'Does not diagnose', id: 'Tidak mendiagnosis' }, copy: { en: 'Patterns, never conditions.', id: 'Pola, bukan vonis kondisi.' } },
  { icon: Shield, title: { en: 'Does not prescribe', id: 'Tidak meresepkan' }, copy: { en: 'No treatment or medication advice.', id: 'Tanpa saran pengobatan atau obat.' } },
  { icon: UserRoundCheck, title: { en: 'Does not replace professionals', id: 'Tidak menggantikan profesional' }, copy: { en: 'A first step, not the destination.', id: 'Langkah awal, bukan tujuan akhir.' } },
  { icon: HeartHandshake, title: { en: 'Routes serious concerns', id: 'Mengarahkan kondisi serius' }, copy: { en: 'Real risk goes to real people.', id: 'Risiko nyata diarahkan ke orang nyata.' } },
]

const sharing: { shared: boolean; label: Text }[] = [
  { shared: true, label: { en: 'Wellbeing pulse & mood direction', id: 'Denyut kesejahteraan & arah mood' } },
  { shared: true, label: { en: 'Safety alerts (no content attached)', id: 'Peringatan keamanan (tanpa isi percakapan)' } },
  { shared: false, label: { en: 'Conversation transcripts', id: 'Transkrip percakapan' } },
  { shared: false, label: { en: 'Journal entries', id: 'Isi jurnal' } },
  { shared: false, label: { en: 'Saved memories', id: 'Memori tersimpan' } },
]

const dataRights: { icon: LucideIcon; label: Text }[] = [
  { icon: Eye, label: { en: 'See everything', id: 'Lihat semuanya' } },
  { icon: Download, label: { en: 'Export anytime', id: 'Ekspor kapan saja' } },
  { icon: Trash2, label: { en: 'Erase your history', id: 'Hapus riwayatmu' } },
  { icon: LockKeyhole, label: { en: 'Encrypted at rest', id: 'Terenkripsi saat disimpan' } },
  { icon: Check, label: { en: 'Clear, readable consent', id: 'Persetujuan yang jelas' } },
  { icon: X, label: { en: 'Never sold to advertisers', id: 'Tidak pernah dijual ke pengiklan' } },
]

export function SafetySection() {
  const { t } = useLang()
  return (
    <section
      id="safety"
      className={cn(
        anchor,
        'mesh-deep grain relative overflow-hidden bg-gradient-to-b from-brown-700 to-brown-900 py-20 text-cream lg:py-28',
      )}
    >
      <div className="container-lumify relative">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <Reveal>
              <SectionHeading
                tone="light"
                eyebrow={t('Safety, privacy & ethics', 'Keamanan, privasi & etika')}
                title={t('AI should know its limits.', 'AI harus tahu batasnya.')}
                description={t('Some moments need a person, not more AI. And your story stays yours.', 'Ada momen yang butuh manusia, bukan AI. Dan ceritamu tetap milikmu.')}
              />
            </Reveal>

            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
              {limits.map((limit, index) => (
                <Reveal as="li" key={limit.title.en} delay={index * 70}>
                  <div className="h-full rounded-3xl border border-cream/15 bg-cream/[0.06] p-5 backdrop-blur-sm transition-all duration-300 ease-lumify hover:-translate-y-0.5 hover:border-custard/30 hover:bg-cream/[0.10]">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cream/[0.12] text-custard">
                      <limit.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-[15px] font-semibold text-cream">{t(limit.title)}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-cream/70">{t(limit.copy)}</p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>

          <Reveal delay={120} className="flex flex-col">
            <div className="rounded-[32px] border border-cream/15 bg-cream/[0.07] p-5 backdrop-blur-sm min-[380px]:p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-custard">{t('What a guardian can see', 'Yang bisa dilihat pendamping')}</p>
              <ul className="mt-5 divide-y divide-cream/10">
                {sharing.map((item) => (
                  <li key={item.label.en} className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                        item.shared ? 'bg-sage/30 text-[#cfe0c4]' : 'bg-cream/10 text-cream/60',
                      )}
                    >
                      {item.shared ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <span className={cn('min-w-0 flex-1 text-sm', item.shared ? 'text-cream' : 'text-cream/70')}>
                      {t(item.label)}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium',
                        item.shared ? 'bg-sage/25 text-[#cfe0c4]' : 'bg-cream/10 text-cream/60',
                      )}
                    >
                      {item.shared ? t('With consent', 'Dengan izin') : t('Never', 'Tidak pernah')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <ul className="mt-4 grid gap-3 min-[380px]:grid-cols-2">
              {dataRights.map((right) => (
                <li
                  key={right.label.en}
                  className="flex items-center gap-2.5 rounded-2xl border border-cream/10 bg-cream/[0.05] px-4 py-3 text-sm text-cream/85"
                >
                  <right.icon className="h-4 w-4 shrink-0 text-custard" aria-hidden="true" />
                  {t(right.label)}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={140}>
          <p className="relative mt-16 border-t border-cream/15 pt-10 text-center font-serif text-[26px] leading-snug text-custard sm:text-[34px]">
            <span
              className="absolute left-1/2 top-0 h-px w-24 -translate-x-1/2 bg-gradient-to-r from-transparent via-apricot to-transparent"
              aria-hidden="true"
            />
            {t('Some conversations should lead to a human.', 'Ada percakapan yang seharusnya berujung pada manusia.')}
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------ Impact & roadmap ----------------------------- */

const roadmap: { year: string; milestone: Text; items: Text[]; tone: string }[] = [
  {
    year: '2026',
    milestone: { en: 'MVP Foundation', id: 'Fondasi MVP' },
    items: [
      { en: 'MVP development', id: 'Pengembangan MVP' },
      { en: 'Alpha pilot on campuses', id: 'Uji pilot alpha di kampus' },
      { en: 'Iteration from feedback', id: 'Iterasi dari umpan balik' },
      { en: 'Partners & IP registration', id: 'Mitra & registrasi HAKI' },
    ],
    tone: 'bg-brown',
  },
  {
    year: '2027',
    milestone: { en: 'National Soft Launch', id: 'Soft Launch Nasional' },
    items: [
      { en: 'Clinical validation', id: 'Validasi klinis' },
      { en: 'Early commercial launch', id: 'Peluncuran komersial awal' },
      { en: 'Mental health awareness campaign', id: 'Kampanye kesadaran kesehatan mental' },
      { en: 'Workplace wellbeing (B2B)', id: 'Kesejahteraan di tempat kerja (B2B)' },
    ],
    tone: 'bg-apricot',
  },
  {
    year: '2028',
    milestone: { en: 'Gradual Expansion', id: 'Ekspansi Bertahap' },
    items: [
      { en: 'Full national launch', id: 'Peluncuran nasional penuh' },
      { en: 'Feature upgrades', id: 'Peningkatan fitur' },
      { en: 'Schools & communities', id: 'Sekolah & komunitas' },
      { en: 'Preparing to go global', id: 'Persiapan ke tingkat global' },
    ],
    tone: 'bg-sage',
  },
]

const sdgs: { n: number; title: Text; note: Text; tone: string; primary?: boolean }[] = [
  {
    n: 3,
    title: { en: 'Good health & well-being', id: 'Kehidupan sehat & sejahtera' },
    note: { en: 'Target 3.4: promote mental health and well-being.', id: 'Target 3.4: meningkatkan kesehatan mental dan kesejahteraan.' },
    tone: 'bg-[#4C9F38]',
    primary: true,
  },
  { n: 4, title: { en: 'Quality education', id: 'Pendidikan berkualitas' }, note: { en: 'Mental health literacy for students.', id: 'Literasi kesehatan mental untuk pelajar.' }, tone: 'bg-[#C5192D]' },
  { n: 10, title: { en: 'Reduced inequalities', id: 'Berkurangnya kesenjangan' }, note: { en: 'Free, inclusive and accessible.', id: 'Gratis, inklusif, dan mudah diakses.' }, tone: 'bg-[#DD1367]' },
]

export function ImpactSection() {
  const { t } = useLang()
  return (
    <section id="impact" className={cn(anchor, 'py-20 lg:py-28')}>
      <div className="container-lumify">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <Reveal>
              <SectionHeading
                eyebrow={t('Impact', 'Dampak')}
                title={t('Healthier digital lives for Indonesia Emas 2045.', 'Hidup digital yang lebih sehat untuk Indonesia Emas 2045.')}
                description={t('Our goal: one million people supported early, before stress becomes a crisis.', 'Target kami: satu juta orang terbantu lebih awal, sebelum stres menjadi krisis.')}
              />
            </Reveal>
            <Reveal delay={80}>
              <ul className="mt-8 grid gap-3">
                {sdgs.map((sdg) => (
                  <li
                    key={sdg.n}
                    className={cn(
                      'flex items-center gap-4 rounded-2xl border bg-surface p-3 pr-5 shadow-card',
                      sdg.primary ? 'border-[#4C9F38]/40 ring-1 ring-[#4C9F38]/20' : 'border-line',
                    )}
                  >
                    <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white', sdg.tone)}>
                      {sdg.n}
                    </span>
                    <span className="min-w-0 text-[13px] leading-snug">
                      <span className="font-semibold text-brown-dark">
                        SDG {sdg.n} · {t(sdg.title)}
                      </span>
                      <span className="block text-ink-secondary">{t(sdg.note)}</span>
                    </span>
                    {sdg.primary && (
                      <span className="ml-auto shrink-0 rounded-full bg-[#4C9F38]/15 px-2.5 py-1 text-[11px] font-semibold text-[#3f8a2e] dark:text-[#8fd27a]">
                        {t('Main focus', 'Fokus utama')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Reveal>

          </div>

          <div>
            <Reveal>
              <p className="eyebrow inline-flex items-center gap-2">
                <span className="h-px w-6 bg-apricot-300" aria-hidden="true" />
                {t('Roadmap', 'Peta jalan')}
              </p>
            </Reveal>
            <ol className="relative mt-6 space-y-5 border-l-2 border-dashed border-apricot-300/70 pl-7">
              {roadmap.map((phase, index) => (
                <Reveal as="li" key={phase.year} delay={index * 100} className="relative">
                  <span
                    aria-hidden="true"
                    className={cn('absolute -left-[37px] top-6 h-4 w-4 rounded-full ring-4 ring-background', phase.tone)}
                  />
                  <div className="rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-0.5 hover:shadow-lift">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-serif text-[32px] leading-none text-brown-dark">{phase.year}</p>
                      <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">
                        {t('Phase', 'Fase')} {index + 1} · {t(phase.milestone)}
                      </p>
                    </div>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {phase.items.map((item, q) => (
                        <li key={item.en} className="flex items-start gap-2 text-sm text-ink-secondary">
                          <span className="mt-0.5 shrink-0 rounded-md bg-muted px-1.5 text-[10.5px] font-semibold text-ink-muted tabular">
                            Q{q + 1}
                          </span>
                          {t(item)}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------- Support ---------------------------------- */

const pathways: { icon: LucideIcon; title: Text; copy: Text }[] = [
  { icon: Users, title: { en: 'Someone you trust', id: 'Orang yang kamu percaya' }, copy: { en: 'Your Circle of Trust, one tap away.', id: 'Lingkar Kepercayaanmu, satu ketukan saja.' } },
  { icon: Stethoscope, title: { en: 'A professional', id: 'Tenaga profesional' }, copy: { en: 'Psychologists and counsellors near you or online.', id: 'Psikolog dan konselor di dekatmu atau online.' } },
  { icon: PhoneCall, title: { en: 'Crisis support', id: 'Bantuan krisis' }, copy: { en: 'Urgent? Lumify points you to real people.', id: 'Darurat? Lumify mengarahkanmu ke orang nyata.' } },
]

const faqs: { q: Text; a: Text }[] = [
  {
    q: { en: 'How does Lumify fit digital wellbeing?', id: 'Bagaimana Lumify mendukung digital wellbeing?' },
    a: {
      en: 'It turns your phone into a tool for balance: check stress and screen habits, focus with mindful breaks, and get support before strain becomes a crisis.',
      id: 'Lumify mengubah ponselmu menjadi alat keseimbangan: cek stres dan kebiasaan layar, fokus dengan jeda sadar, dan dapatkan dukungan sebelum tekanan menjadi krisis.',
    },
  },
  {
    q: { en: 'Does Lumify replace therapy?', id: 'Apakah Lumify menggantikan terapi?' },
    a: {
      en: 'No. Lumify is early support. It does not diagnose or treat, and it recommends a professional when needed.',
      id: 'Tidak. Lumify adalah dukungan awal. Lumify tidak mendiagnosis atau mengobati, dan menyarankan tenaga profesional bila perlu.',
    },
  },
  {
    q: { en: 'What is the WHO-5 check?', id: 'Apa itu cek WHO-5?' },
    a: {
      en: 'A five-question wellbeing index from the World Health Organization. Lumify shows your score over time, as reflection, not diagnosis.',
      id: 'Indeks kesejahteraan lima pertanyaan dari Organisasi Kesehatan Dunia (WHO). Lumify menampilkan skormu dari waktu ke waktu, sebagai refleksi, bukan diagnosis.',
    },
  },
  {
    q: { en: 'Can my parent read my conversations?', id: 'Apakah orang tuaku bisa membaca percakapanku?' },
    a: {
      en: 'No. Guardians only see patterns and safety alerts, and only if you allow it.',
      id: 'Tidak. Pendamping hanya melihat pola dan peringatan keamanan, itu pun jika kamu mengizinkan.',
    },
  },
  {
    q: { en: 'What happens if I say something serious?', id: 'Apa yang terjadi jika aku mengatakan hal serius?' },
    a: {
      en: 'Lumify switches to safety mode and helps you reach someone you trust or a professional, without sharing what you said.',
      id: 'Lumify beralih ke mode aman dan membantumu menghubungi orang yang kamu percaya atau profesional, tanpa membagikan apa yang kamu katakan.',
    },
  },
  {
    q: { en: 'Do I need the Lumify Companion plush?', id: 'Apakah aku butuh boneka Lumify Companion?' },
    a: {
      en: 'No. The app works on its own. The Companion plush is optional and still a prototype.',
      id: 'Tidak. Aplikasinya berfungsi sendiri. Boneka Companion bersifat opsional dan masih prototipe.',
    },
  },
]

export function SupportSection() {
  const [open, setOpen] = useState<number | null>(0)
  const { t } = useLang()

  return (
    <section id="support" className={cn(anchor, 'bg-cream/60 py-20 lg:py-28')}>
      <div className="container-lumify">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow={t('Support', 'Dukungan')}
            title={t('You never have to go through it alone.', 'Kamu tidak harus melaluinya sendirian.')}
            description={t('When you need more, Lumify helps you reach people.', 'Saat butuh lebih, Lumify membantumu menjangkau orang lain.')}
          />
        </Reveal>

        <ul className="mt-12 grid gap-4 md:grid-cols-3 lg:gap-5">
          {pathways.map((pathway, index) => (
            <Reveal as="li" key={pathway.title.en} delay={index * 80}>
              <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:border-apricot-200 hover:shadow-lift sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset">
                    <pathway.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-3xl leading-none text-apricot-300">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-brown-dark">{t(pathway.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{t(pathway.copy)}</p>
              </div>
            </Reveal>
          ))}
        </ul>

        <div className="mt-16 grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <Reveal>
            <h3 className="heading-serif text-[30px] leading-tight sm:text-[36px]">{t('Questions people ask first.', 'Pertanyaan yang sering diajukan.')}</h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-secondary">
              {t('Short answers before you start.', 'Jawaban singkat sebelum kamu mulai.')}
            </p>
            <AlertCard tone="urgent" icon={Shield} title={t('Lumify is not an emergency service', 'Lumify bukan layanan darurat')} className="mt-8">
              {t(
                'If you or someone else is in immediate danger, contact local emergency services. In Indonesia, call 112, or reach the SEJIWA line on 119 extension 8.',
                'Jika kamu atau orang lain dalam bahaya, hubungi layanan darurat. Di Indonesia, hubungi 112, atau layanan SEJIWA di 119 ext. 8.',
              )}
            </AlertCard>
          </Reveal>

          <Reveal delay={100}>
            <ul className="space-y-3">
              {faqs.map((faq, index) => {
                const isOpen = open === index
                return (
                  <li
                    key={faq.q.en}
                    className={cn(
                      'overflow-hidden rounded-3xl border bg-surface shadow-card transition-colors duration-300',
                      isOpen ? 'border-apricot-200' : 'border-line',
                    )}
                  >
                    <h4>
                      <button
                        type="button"
                        id={`faq-q-${index}`}
                        aria-expanded={isOpen}
                        aria-controls={`faq-a-${index}`}
                        onClick={() => setOpen(isOpen ? null : index)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-brown-dark sm:px-6 sm:py-5"
                      >
                        {t(faq.q)}
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ease-lumify',
                            isOpen ? 'rotate-45 bg-apricot text-white' : 'bg-cream text-brown',
                          )}
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </button>
                    </h4>
                    <div
                      id={`faq-a-${index}`}
                      role="region"
                      aria-labelledby={`faq-q-${index}`}
                      className={cn(
                        'grid transition-all duration-300 ease-lumify',
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                      )}
                    >
                      <div className="overflow-hidden" inert={!isOpen}>
                        <p className="px-5 pb-5 text-sm leading-relaxed text-ink-secondary sm:px-6">{t(faq.a)}</p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------- Final CTA --------------------------------- */

export function FinalCTA() {
  const { t } = useLang()
  return (
    <section className="py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal>
          <div className="mesh-warm grain relative overflow-hidden rounded-[36px] border border-custard/60 bg-cream px-6 py-16 text-center sm:px-12 lg:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cream/80 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-apricot/20 blur-3xl"
            />
            <div className="relative mx-auto max-w-3xl">
              <LumifyBear pose="wave" className="mx-auto mb-6 w-20 animate-float sm:w-24" />
              <h2 className="heading-serif text-[32px] leading-[1.14] sm:text-[44px]">
                {t('Take a breath. Check in. Feel lighter today.', 'Tarik napas. Check-in. Rasakan lebih ringan hari ini.')}
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                {t('You don’t have to know what to say. Just start. Lumify will meet you there.', 'Kamu tidak perlu tahu harus berkata apa. Mulai saja. Lumify akan menemanimu.')}
              </p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <ButtonLink to="/signup" size="lg" className="group">
                  {t('Get started, it’s free', 'Mulai sekarang, gratis')}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </ButtonLink>
                <ButtonLink to="/login" variant="outline" size="lg">
                  {t('I already have an account', 'Aku sudah punya akun')}
                </ButtonLink>
              </div>
              <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink-muted">
                <ShieldCheck className="h-4 w-4 text-sage" aria-hidden="true" />
                {t('Private by default. You choose what is remembered.', 'Privat sejak awal. Kamu yang memilih apa yang diingat.')}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
