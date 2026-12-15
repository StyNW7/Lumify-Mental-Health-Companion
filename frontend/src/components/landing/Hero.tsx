import {
  ArrowRight,
  Accessibility,
  BookHeart,
  HeartHandshake,
  Mic,
  ScanHeart,
  ShieldCheck,
  Sprout,
  Sparkles,
  Wind,
  ClipboardCheck,
  Smartphone,
  Timer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '../ui/Button'
import { Reveal } from '../ui/Brand'
import { PhoneMockup, StatusChip } from './Mockups'
import { LumifyBear } from '../ui/LumifyBear'
import { CountUp, useSpotlight } from './motion'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

export function Hero() {
  const stage = useSpotlight<HTMLElement>()
  const { t } = useLang()

  return (
    <section
      ref={stage}
      className="hero-spotlight mesh-warm grain relative flex min-h-[calc(100svh-72px)] items-center overflow-hidden pb-24 pt-10 lg:pb-20 lg:pt-6"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-48 h-[560px] w-[560px] rounded-full bg-cream/70 blur-3xl" />
        <div className="absolute -right-32 top-16 h-[460px] w-[460px] rounded-full bg-custard/35 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-[340px] w-[340px] rounded-full bg-apricot-soft/45 blur-3xl" />
      </div>

      <div className="container-lumify relative w-full">
        <div className="grid items-center gap-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2.5 rounded-full border border-line/80 bg-surface/70 py-1.5 pl-2 pr-4 text-xs font-medium text-brown shadow-card backdrop-blur">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-apricot/15">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-apricot" aria-hidden="true" />
                </span>
                {t('SDG 3 · Smart Lifestyle & Digital Wellbeing', 'SDG 3 · Gaya Hidup Cerdas & Digital Wellbeing')}
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="mt-7 heading-serif text-[44px] leading-[1.04] sm:text-[58px] lg:text-[68px]">
                {t('Always online,', 'Selalu online,')}
                <br />
                <span className="relative inline-block text-apricot">
                  {t('never alone.', 'tak pernah sendiri.')}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 420 12"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1 left-0 h-2.5 w-full text-custard dark:text-apricot-300"
                  >
                    <path
                      d="M2 8C90 3 200 2 418 6"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      fill="none"
                      className="hero-underline"
                    />
                  </svg>
                </span>
              </h1>
            </Reveal>

            <Reveal delay={140}>
              <p className="mt-8 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                {t(
                  'Lumify helps you manage stress, screen time and mood in a digital-first life. It notices how you feel, supports you in the moment, and helps you grow, without judgment.',
                  'Lumify membantumu mengelola stres, waktu layar, dan suasana hati di tengah hidup yang serba digital. Lumify mengenali perasaanmu, mendampingimu saat itu juga, dan membantumu bertumbuh, tanpa menghakimi.',
                )}
              </p>
            </Reveal>

            <Reveal delay={200}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <ButtonLink to="/signup" size="lg" className="group sm:w-auto">
                  {t('Start for free', 'Mulai gratis')}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </ButtonLink>
                <ButtonLink to="/login" variant="secondary" size="lg" className="group">
                  <Sparkles className="h-4 w-4 text-apricot" aria-hidden="true" />
                  {t('Try the demo', 'Coba akun demo')}
                </ButtonLink>
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                {t('Demo: one click, no sign-up. Pick the user or the guardian view.', 'Demo: satu klik, tanpa daftar. Pilih sisi pengguna atau pendamping.')}
              </p>
            </Reveal>

            <Reveal delay={260}>
              <ul className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line/70 pt-6">
                {[
                  { icon: ShieldCheck, text: t('Support, not diagnosis', 'Dukungan, bukan diagnosis'), tone: 'text-sage' },
                  { icon: Mic, text: t('Private by default', 'Privat sejak awal'), tone: 'text-brown-soft' },
                  { icon: Accessibility, text: t('Inclusive by design', 'Inklusif untuk semua'), tone: 'text-apricot' },
                ].map((item) => (
                  <li key={item.text} className="inline-flex items-center gap-2 text-sm text-ink-muted">
                    <item.icon className={cn('h-4 w-4', item.tone)} aria-hidden="true" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={160} className="relative">
            <div className="hero-tilt relative mx-auto flex max-w-[520px] items-center justify-center">
              {/* Soft plinth behind the composition */}
              <div
                aria-hidden="true"
                className="absolute inset-x-6 bottom-2 top-10 rounded-[46%_46%_38%_38%/40%_40%_22%_22%] bg-gradient-to-b from-white/50 to-transparent blur-2xl dark:from-apricot/10"
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[8%] aspect-square w-[88%] -translate-x-1/2 animate-spin-slow rounded-full border border-dashed border-apricot-300/60"
              />
              <LumifyBear pose="welcome" className="relative w-full max-w-[460px]" />
              <PhoneMockup className="absolute -bottom-10 -left-2 hidden scale-[0.86] sm:block lg:-left-12 lg:scale-95" />
              <StatusChip
                icon={ScanHeart}
                title="Detect"
                subtitle={t('Notices how you feel', 'Mengenali perasaanmu')}
                className="absolute -top-1 right-0 hidden sm:flex lg:-right-8"
              />
              <StatusChip
                icon={HeartHandshake}
                title="Support"
                subtitle={t('Right there with you', 'Selalu menemanimu')}
                className="absolute right-0 top-[42%] hidden [animation-delay:-2.5s] lg:flex lg:-right-10"
              />
              <StatusChip
                icon={Sprout}
                title="Grow"
                subtitle={t('Stronger, over time', 'Makin kuat dari waktu ke waktu')}
                className="absolute bottom-6 right-4 hidden [animation-delay:-4.5s] lg:flex"
              />
            </div>
          </Reveal>
        </div>
      </div>

      <Link
        to="/#why"
        className="group absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-muted transition-colors hover:text-brown-dark sm:flex"
      >
        {t('Scroll', 'Gulir')}
        <span className="flex h-9 w-6 justify-center rounded-full border border-line-strong pt-1.5">
          <span className="h-2 w-1 animate-scroll-cue rounded-full bg-apricot" />
        </span>
      </Link>
    </section>
  )
}

/* ------------------------------ Feature marquee ----------------------------- */

const ribbon: { icon: LucideIcon; label: Text }[] = [
  { icon: ScanHeart, label: { en: 'Mood check-in', id: 'Check-in suasana hati' } },
  { icon: ClipboardCheck, label: { en: 'WHO-5 wellbeing check', id: 'Cek kesejahteraan WHO-5' } },
  { icon: Smartphone, label: { en: 'Digital balance check', id: 'Cek keseimbangan digital' } },
  { icon: Timer, label: { en: 'Focus & mindful breaks', id: 'Fokus & jeda sadar' } },
  { icon: BookHeart, label: { en: 'Journaling', id: 'Jurnal' } },
  { icon: Mic, label: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' } },
  { icon: Wind, label: { en: 'Grounding & breathing', id: 'Grounding & pernapasan' } },
  { icon: Sparkles, label: { en: 'Daily motivation', id: 'Motivasi harian' } },
  { icon: HeartHandshake, label: { en: 'Haptic hug', id: 'Pelukan haptik' } },
  { icon: Sprout, label: { en: 'Weekly insights', id: 'Wawasan mingguan' } },
  { icon: ShieldCheck, label: { en: 'Professional support', id: 'Bantuan profesional' } },
]

export function FeatureRibbon() {
  const { t } = useLang()
  const items = [...ribbon, ...ribbon]
  return (
    <section aria-label={t('What Lumify includes', 'Yang ada di Lumify')} className="relative overflow-hidden border-y border-line bg-surface/80 py-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-surface to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-surface to-transparent"
      />
      <ul className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
        {items.map((item, index) => (
          <li
            key={`${item.label.en}-${index}`}
            aria-hidden={index >= ribbon.length || undefined}
            className="flex shrink-0 items-center gap-2.5 rounded-full border border-line bg-background px-4 py-2 text-sm font-medium text-brown"
          >
            <item.icon className="h-4 w-4 text-apricot" aria-hidden="true" />
            {t(item.label)}
          </li>
        ))}
      </ul>
    </section>
  )
}

/* -------------------------------- Why it matters ---------------------------- */

const stats: {
  value: number
  decimals?: number
  prefix?: string
  suffix?: Text
  label: Text
  source: string
  tone: string
}[] = [
  {
    value: 80.66,
    decimals: 2,
    suffix: { en: '%', id: '%' },
    label: {
      en: 'of Indonesians are online: 229 million people living a digital-first life.',
      id: 'warga Indonesia sudah online: 229 juta orang hidup serba digital.',
    },
    source: 'APJII, 2025',
    tone: 'text-brown-600',
  },
  {
    value: 7,
    suffix: { en: 'h 22m', id: ' jam 22 mnt' },
    label: {
      en: 'spent online every day. Screens fill our work, rest and sleep.',
      id: 'dihabiskan online setiap hari. Layar mengisi kerja, istirahat, hingga tidur.',
    },
    source: 'DataReportal, 2025',
    tone: 'text-apricot',
  },
  {
    value: 1,
    suffix: { en: ' in 3', id: ' dari 3' },
    label: {
      en: 'Indonesian teens face a mental health problem, yet only 2.6% get professional help.',
      id: 'remaja Indonesia mengalami masalah kesehatan mental, namun hanya 2,6% yang mendapat bantuan profesional.',
    },
    source: 'I-NAMHS, 2022',
    tone: 'text-apricot-700',
  },
  {
    value: 12,
    suffix: { en: ' billion', id: ' miliar' },
    label: {
      en: 'workdays are lost each year to depression and anxiety, costing nearly US$1 trillion.',
      id: 'hari kerja hilang tiap tahun karena depresi dan kecemasan, merugikan hampir US$1 triliun.',
    },
    source: 'WHO & ILO, 2022',
    tone: 'text-sage-deep',
  },
]

export function WhySection() {
  const { t } = useLang()
  return (
    <section id="why" className="scroll-mt-[72px] py-20 lg:py-28">
      <div className="container-lumify">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal>
            <p className="eyebrow inline-flex items-center gap-2">
              <span className="h-px w-6 bg-apricot-300" aria-hidden="true" />
              {t('The problem', 'Masalahnya')}
            </p>
            <h2 className="mt-4 heading-serif text-[34px] leading-[1.12] sm:text-[44px] lg:text-[50px]">
              {t('More connected than ever. More drained than ever.', 'Makin terhubung, makin terkuras.')}
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-[17px]">
              {t(
                'Endless notifications, late-night scrolling and always-on work wear down focus, sleep and mood. Help is costly, stigma keeps people quiet, and stress is noticed too late.',
                'Notifikasi tanpa henti, scrolling larut malam, dan kerja yang selalu "on" menggerus fokus, tidur, dan suasana hati. Bantuan mahal, stigma membuat orang diam, dan stres baru disadari saat sudah berat.',
              )}
            </p>
            <ul className="mt-7 flex flex-wrap gap-2">
              {[
                t('Stress & burnout', 'Stres & burnout'),
                t('Screen overload', 'Kelebihan layar'),
                t('Poor sleep & focus', 'Tidur & fokus terganggu'),
                t('Loneliness', 'Kesepian'),
                t('Late detection', 'Terlambat terdeteksi'),
              ].map((chip) => (
                <li key={chip} className="rounded-full border border-terracotta/25 bg-terracotta-soft px-3 py-1 text-xs font-semibold text-terracotta-dark">
                  {chip}
                </li>
              ))}
            </ul>
          </Reveal>

          <ul className="grid gap-4 sm:grid-cols-2">
            {stats.map((stat, index) => (
              <Reveal as="li" key={stat.source + index} delay={index * 80}>
                <div className="group h-full rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:shadow-lift">
                  <p className={cn('font-serif text-[44px] leading-none sm:text-[50px]', stat.tone)}>
                    <CountUp
                      value={stat.value}
                      decimals={stat.decimals}
                      prefix={stat.prefix}
                      suffix={stat.suffix ? t(stat.suffix) : undefined}
                    />
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-brown">{t(stat.label)}</p>
                  <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                    {stat.source}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal delay={120}>
          <figure className="relative mx-auto mt-20 max-w-4xl text-center">
            <span
              aria-hidden="true"
              className="absolute -top-10 left-1/2 -translate-x-1/2 font-serif text-[120px] leading-none text-custard dark:text-apricot-300"
            >
              &ldquo;
            </span>
            <blockquote className="relative heading-serif text-[26px] leading-[1.3] sm:text-[34px] lg:text-[38px]">
              {t(
                'How do we create a safe space where anyone can talk without fear of judgment, and ',
                'Bagaimana kita menciptakan ruang aman, di mana siapa pun bisa bercerita tanpa takut dihakimi, dan ',
              )}
              <span className="text-apricot">{t('feel heard and supported?', 'merasa didengar serta didukung?')}</span>
            </blockquote>
            <figcaption className="mt-6 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
              {t('The question Lumify is built to answer', 'Pertanyaan yang ingin dijawab Lumify')}
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}
