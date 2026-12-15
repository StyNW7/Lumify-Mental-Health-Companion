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
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '../ui/Button'
import { Reveal } from '../ui/Brand'
import { PhoneMockup, StatusChip } from './Mockups'
import { LumifyBear } from '../ui/LumifyBear'
import { CountUp, useSpotlight } from './motion'
import { cn } from '../../lib/cn'

export function Hero() {
  const stage = useSpotlight<HTMLElement>()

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
                Detect. Support. Grow.
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="mt-7 heading-serif text-[44px] leading-[1.04] sm:text-[58px] lg:text-[68px]">
                A safe space to talk,
                <br />
                <span className="relative inline-block text-apricot">
                  feel heard, and grow.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 420 12"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1 left-0 h-2.5 w-full text-custard"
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
                Lumify is a mental health companion, a huggable plush and an app, that notices how you
                feel, stays with you, and helps you grow. No judgment.
              </p>
            </Reveal>

            <Reveal delay={200}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <ButtonLink to="/signup" size="lg" className="group sm:w-auto">
                  Meet Lumify
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </ButtonLink>
                <ButtonLink to="/#framework" variant="secondary" size="lg">
                  See How It Works
                </ButtonLink>
              </div>
            </Reveal>

            <Reveal delay={260}>
              <ul className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line/70 pt-6">
                {[
                  { icon: ShieldCheck, text: 'Support, not diagnosis', tone: 'text-sage' },
                  { icon: Mic, text: 'Private by default', tone: 'text-brown-soft' },
                  { icon: Accessibility, text: 'Inclusive by design', tone: 'text-apricot' },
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
                className="absolute inset-x-6 bottom-2 top-10 rounded-[46%_46%_38%_38%/40%_40%_22%_22%] bg-gradient-to-b from-white/50 to-transparent blur-2xl"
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
                subtitle="Notices how you feel"
                className="absolute -top-1 right-0 hidden sm:flex lg:-right-8"
              />
              <StatusChip
                icon={HeartHandshake}
                title="Support"
                subtitle="Right there with you"
                className="absolute right-0 top-[42%] hidden [animation-delay:-2.5s] lg:flex lg:-right-10"
              />
              <StatusChip
                icon={Sprout}
                title="Grow"
                subtitle="Stronger, over time"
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
        Scroll
        <span className="flex h-9 w-6 justify-center rounded-full border border-line-strong pt-1.5">
          <span className="h-2 w-1 animate-scroll-cue rounded-full bg-apricot" />
        </span>
      </Link>
    </section>
  )
}

/* ------------------------------ Feature marquee ----------------------------- */

const ribbon: { icon: LucideIcon; label: string }[] = [
  { icon: ScanHeart, label: 'Mood check-in' },
  { icon: BookHeart, label: 'Journaling' },
  { icon: Sparkles, label: 'Daily motivation' },
  { icon: Wind, label: 'Grounding techniques' },
  { icon: Mic, label: 'Talk to Lumify' },
  { icon: HeartHandshake, label: 'Haptic hug' },
  { icon: Sprout, label: 'Mood analytics' },
  { icon: Accessibility, label: 'Accessibility modes' },
  { icon: ShieldCheck, label: 'Professional recommendation' },
]

export function FeatureRibbon() {
  const items = [...ribbon, ...ribbon]
  return (
    <section aria-label="What Lumify includes" className="relative overflow-hidden border-y border-line bg-surface/80 py-5">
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
            key={`${item.label}-${index}`}
            aria-hidden={index >= ribbon.length || undefined}
            className="flex shrink-0 items-center gap-2.5 rounded-full border border-line bg-background px-4 py-2 text-sm font-medium text-brown"
          >
            <item.icon className="h-4 w-4 text-apricot" aria-hidden="true" />
            {item.label}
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
  suffix?: string
  label: string
  source: string
  tone: string
}[] = [
  {
    value: 1,
    prefix: '',
    suffix: ' in 3',
    label: 'Indonesian teens face a mental health problem.',
    source: 'I-NAMHS, 2022',
    tone: 'text-brown-600',
  },
  {
    value: 2.6,
    decimals: 1,
    suffix: '%',
    label: 'of them ever get professional help.',
    source: 'I-NAMHS, 2022',
    tone: 'text-apricot',
  },
  {
    value: 363362,
    label: 'teens showed signs of depression in national screening.',
    source: 'CKG Kemenkes, 2025',
    tone: 'text-apricot-700',
  },
  {
    value: 40,
    suffix: '%',
    label: 'of people with disabilities face mental health issues.',
    source: 'Kemenkes RI, 2025',
    tone: 'text-sage-deep',
  },
]

export function WhySection() {
  return (
    <section id="why" className="scroll-mt-[72px] py-20 lg:py-28">
      <div className="container-lumify">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal>
            <p className="eyebrow inline-flex items-center gap-2">
              <span className="h-px w-6 bg-apricot-300" aria-hidden="true" />
              Why Lumify
            </p>
            <h2 className="mt-4 heading-serif text-[34px] leading-[1.12] sm:text-[44px] lg:text-[50px]">
              Too many people are carrying it alone.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-[17px]">
              Help is expensive, stigma keeps people quiet, and most apps feel cold. Lumify steps in
              early, before things get too heavy.
            </p>
          </Reveal>

          <ul className="grid gap-4 sm:grid-cols-2">
            {stats.map((stat, index) => (
              <Reveal as="li" key={stat.label} delay={index * 80}>
                <div className="group h-full rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:shadow-lift">
                  <p className={cn('font-serif text-[44px] leading-none sm:text-[52px]', stat.tone)}>
                    <CountUp
                      value={stat.value}
                      decimals={stat.decimals}
                      prefix={stat.prefix}
                      suffix={stat.suffix}
                    />
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-brown">{stat.label}</p>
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
              className="absolute -top-10 left-1/2 -translate-x-1/2 font-serif text-[120px] leading-none text-custard"
            >
              &ldquo;
            </span>
            <blockquote className="relative heading-serif text-[26px] leading-[1.3] sm:text-[34px] lg:text-[38px]">
              How do we create a safe space where anyone can talk without fear of judgment, and{' '}
              <span className="text-apricot">feel heard and supported?</span>
            </blockquote>
            <figcaption className="mt-6 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
              The question Lumify is built to answer
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}
