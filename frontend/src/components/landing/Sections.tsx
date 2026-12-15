import { useEffect, useRef, useState } from 'react'
import {
  Accessibility,
  Activity,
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

/* Sticky navbar is 72px; keep anchored headings clear of it. */
const anchor = 'scroll-mt-[72px]'

type Availability = 'app' | 'companion' | 'roadmap'

const availabilityLabel: Record<Availability, string> = {
  app: 'In the app',
  companion: 'Companion',
  roadmap: 'Roadmap',
}

function AvailabilityTag({ value, tone = 'light' }: { value: Availability; tone?: 'light' | 'dark' }) {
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
      {availabilityLabel[value]}
    </span>
  )
}

/* ------------------------- Framework: Detect · Support · Grow ------------------------ */

interface Stage {
  key: 'detect' | 'support' | 'grow'
  label: string
  promise: string
  copy: string
  icon: LucideIcon
  pose: BearPose
  accent: string
  soft: string
  bar: string
  features: { icon: LucideIcon; title: string; copy: string; availability: Availability }[]
  outcomes: string[]
}

const stages: Stage[] = [
  {
    key: 'detect',
    label: 'Detect',
    promise: 'Recognise how you feel',
    copy: 'Feelings are hard to name. Lumify notices gently, no long forms needed.',
    icon: ScanHeart,
    pose: 'thinking',
    accent: 'text-brown-600',
    soft: 'from-cream via-surface to-surface border-brown-200/70',
    bar: 'bg-brown',
    features: [
      { icon: TrendingUp, title: 'Mood check-in', copy: 'Name today in one tap.', availability: 'app' },
      { icon: NotebookPen, title: 'Daily journal', copy: 'Private notes, only for you.', availability: 'app' },
      { icon: Activity, title: 'Emotional awareness', copy: 'See what lifts you, and what weighs.', availability: 'app' },
      { icon: Mic, title: 'Voice & touch signals', copy: 'Talk or hug. No screen needed.', availability: 'companion' },
    ],
    outcomes: ['Your emotions feel validated', 'You feel understood'],
  },
  {
    key: 'support',
    label: 'Support',
    promise: 'Right there with you',
    copy: 'Hard moments often come at night. Lumify stays with you, right away.',
    icon: HeartHandshake,
    pose: 'love',
    accent: 'text-apricot-700',
    soft: 'from-apricot-50 via-surface to-surface border-apricot-200/70',
    bar: 'bg-apricot',
    features: [
      { icon: AudioLines, title: 'Talk to Lumify', copy: 'A calm voice chat, anytime.', availability: 'app' },
      { icon: Wind, title: 'Grounding & breathing', copy: '5-4-3-2-1 and breathing, in one tap.', availability: 'app' },
      { icon: Sparkles, title: 'Daily motivation', copy: 'A gentle note for your day.', availability: 'app' },
      { icon: Vibrate, title: 'Haptic hug & soft light', copy: 'A soothing pulse when you hold it.', availability: 'companion' },
    ],
    outcomes: ['Someone to talk to', 'A safe space, day and night'],
  },
  {
    key: 'grow',
    label: 'Grow',
    promise: 'Stronger, over time',
    copy: 'Understand your patterns, build resilience, and reach real people when needed.',
    icon: Sprout,
    pose: 'reading',
    accent: 'text-sage-deep',
    soft: 'from-sage-soft via-surface to-surface border-sage/25',
    bar: 'bg-sage',
    features: [
      { icon: Activity, title: 'Mood analytics', copy: 'Your trends. Never a diagnosis.', availability: 'app' },
      { icon: BookOpenText, title: 'Mindfulness content', copy: 'Short guides, when you are ready.', availability: 'app' },
      { icon: Stethoscope, title: 'Professional recommendation', copy: 'A path to psychologists and counsellors.', availability: 'app' },
      { icon: Users, title: 'Peer-to-peer community', copy: 'Anonymous, moderated support circles.', availability: 'roadmap' },
    ],
    outcomes: ['Self-aware and mindful', 'More open with others', 'Resilient for the long term'],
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
                  eyebrow="The Lumify framework"
                  title={
                    <>
                      <span className="text-brown-600">Detect.</span>{' '}
                      <span className="text-apricot-700">Support.</span>{' '}
                      <span className="text-sage-deep">Grow.</span>
                    </>
                  }
                  description="Notice early. Stay close in hard moments. Build strength that lasts."
                />

                <div role="tablist" aria-label="Lumify framework stages" className="mt-9 space-y-2.5">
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
                            <span className="block text-sm text-ink-secondary">{item.promise}</span>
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
                    {stage.promise}
                  </h3>
                  <p className="mt-3 max-w-[85%] text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                    {stage.copy}
                  </p>

                  <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                    {stage.features.map((feature, index) => (
                      <li
                        key={feature.title}
                        className="animate-fade-up rounded-2xl border border-line/80 bg-surface/90 p-4 shadow-card"
                        style={{ animationDelay: `${80 + index * 60}ms` }}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <feature.icon className={cn('h-5 w-5', stage.accent)} aria-hidden="true" />
                          <AvailabilityTag value={feature.availability} />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-brown-dark">{feature.title}</p>
                        <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">{feature.copy}</p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line/70 pt-5">
                    <span className="text-xs font-semibold text-ink-muted">How it feels:</span>
                    {stage.outcomes.map((outcome) => (
                      <span
                        key={outcome}
                        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-medium text-brown shadow-card"
                      >
                        <Check className={cn('h-3.5 w-3.5', stage.accent)} aria-hidden="true" />
                        {outcome}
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

const journey: { icon: LucideIcon; title: string; copy: string; tone: string }[] = [
  {
    icon: HandHeart,
    title: 'You talk, or hug',
    copy: 'Open the app or hold the Companion. No script needed.',
    tone: 'from-apricot-400 to-apricot',
  },
  {
    icon: ScanHeart,
    title: 'Lumify Detect',
    copy: 'Lumify recognises how you feel.',
    tone: 'from-brown-400 to-brown-600',
  },
  {
    icon: HeartHandshake,
    title: 'Lumify Support',
    copy: 'A warm reply, grounding and breathing, right away.',
    tone: 'from-apricot-400 to-apricot',
  },
  {
    icon: Sprout,
    title: 'Lumify Grow',
    copy: 'Patterns and practice help you grow.',
    tone: 'from-[#9DB38F] to-sage',
  },
  {
    icon: LifeBuoy,
    title: 'When you need more',
    copy: 'If it is too heavy for an app, Lumify says so.',
    tone: 'from-terracotta/80 to-terracotta',
  },
  {
    icon: Users,
    title: 'Real people',
    copy: 'Your Circle of Trust or a professional.',
    tone: 'from-brown-400 to-brown-600',
  },
]

export function JourneySection() {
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
              eyebrow="How Lumify works"
              title="From a first word to the right help."
              description="Six simple steps, at your own pace."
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
            <Reveal as="li" key={step.title} delay={index * 80} className="relative">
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
                    Step {index + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-brown-dark">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{step.copy}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>

        <Reveal delay={200}>
          <p className="mx-auto mt-10 flex w-fit max-w-full items-start gap-2 rounded-2xl border border-sage/20 bg-sage-soft/80 px-4 py-3 text-sm leading-relaxed text-sage-deep">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Raw audio storage is off by default and stays off unless you turn it on.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/* --------------------------------- Ecosystem -------------------------------- */

const hotspots: { icon: LucideIcon; label: string; copy: string; pos: string }[] = [
  { icon: Mic, label: 'Omnidirectional microphone', copy: 'Hears you from any side.', pos: 'left-[47%] top-[16%]' },
  { icon: Camera, label: 'Sensor camera', copy: 'In the nose, with a privacy shutter.', pos: 'left-[44%] top-[24%]' },
  { icon: Hand, label: 'Haptic vibrator', copy: 'A calming pulse in the paw.', pos: 'left-[9%] top-[36%]' },
  { icon: Volume2, label: 'Mini speaker', copy: 'A warm, calm voice.', pos: 'left-[56%] top-[46%]' },
  { icon: Box, label: 'IoT box', copy: 'The brain, tucked safely inside.', pos: 'left-[42%] top-[60%]' },
  { icon: BatteryCharging, label: 'Battery', copy: 'Lasts through the night.', pos: 'left-[30%] top-[78%]' },
]

const appFeatures = [
  'Journaling',
  'Daily motivation',
  'Mood check-in',
  'Grounding techniques',
  'Professional recommendation',
  'and more',
]

export function EcosystemSection() {
  const [spot, setSpot] = useState(0)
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
            eyebrow="The Lumify ecosystem"
            title="Not just a plush. A friend that is there for you."
            description="A Companion you can hug and talk to, and an app for any device. Together or on their own."
          />
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Reveal>
            <article className="h-full rounded-[32px] border border-cream/15 bg-cream/[0.06] p-5 backdrop-blur-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-custard">Lumify Companion</p>
                <span className="rounded-full border border-cream/20 px-2.5 py-1 text-[11px] text-cream/70">
                  Prototype · product concept
                </span>
              </div>
              <h3 className="mt-3 font-serif text-[28px] leading-tight text-cream sm:text-[32px]">
                Huggable, voice-first, screen-free.
              </h3>

              <div className="mt-6 grid gap-5 sm:grid-cols-[1fr_0.9fr] sm:items-center">
                <div className="relative mx-auto aspect-[540/657] w-full max-w-[280px] rounded-[28px] bg-gradient-to-b from-cream-tint to-apricot-100 p-4 shadow-float">
                  <LumifyBear pose="welcome" className="h-full w-full" />
                  {hotspots.map((item, index) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setSpot(index)}
                      onMouseEnter={() => setSpot(index)}
                      onFocus={() => setSpot(index)}
                      aria-label={item.label}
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
                    <li key={item.label}>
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
                            {item.label}
                          </span>
                          <span
                            className={cn(
                              'grid text-xs leading-relaxed text-cream/65 transition-all duration-300',
                              spot === index ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                            )}
                          >
                            <span className="overflow-hidden">{item.copy}</span>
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
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-custard">Lumify App · web & mobile</p>
              <h3 className="mt-3 font-serif text-[28px] leading-tight text-cream sm:text-[32px]">
                Your private space, wherever you are.
              </h3>

              <div className="mt-6 overflow-hidden rounded-3xl border border-cream/15 bg-background text-ink shadow-float">
                <div className="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-terracotta/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-sage/60" />
                  <span className="ml-3 truncate rounded-md bg-muted px-2 py-0.5 text-[10px] text-ink-muted">
                    lumify · your space
                  </span>
                </div>
                <div className="grid gap-3 p-4 sm:grid-cols-[1.2fr_1fr]">
                  <div className="rounded-2xl border border-line bg-surface p-4">
                    <p className="text-[11px] font-medium text-ink-muted">Good evening</p>
                    <p className="mt-1 text-sm font-semibold text-brown-dark">How does your heart feel today?</p>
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
                        Your feelings are valid, whatever they are today.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-brown-200 bg-cream p-3.5">
                      <Wind className="h-4 w-4 text-brown-600" aria-hidden="true" />
                      <p className="mt-1.5 text-[12px] font-medium leading-snug text-brown-dark">
                        Grounding 5-4-3-2-1 · 3 min
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <ul className="mt-6 flex flex-wrap gap-2">
                {appFeatures.map((feature, index) => (
                  <li
                    key={feature}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-xs font-semibold',
                      index % 2 === 0 ? 'bg-cream/15 text-cream' : 'bg-apricot/25 text-custard',
                    )}
                  >
                    {feature}
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-6 text-sm leading-relaxed text-cream/70">
                No Companion? The app works fully on its own.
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

const features: Record<Audience, { icon: LucideIcon; title: string; copy: string; stage?: Stage['label'] }[]> = {
  you: [
    { icon: TrendingUp, title: 'Mood check-in & patterns', copy: 'Patterns from your check-ins. Never a diagnosis.', stage: 'Detect' },
    { icon: NotebookPen, title: 'Journal & reflections', copy: 'Reflections you choose to keep, only for you.', stage: 'Detect' },
    { icon: Mic, title: 'Talk to Lumify', copy: 'A voice conversation, wherever you are.', stage: 'Support' },
    { icon: Wind, title: 'Grounding toolkit', copy: 'Grounding and breathing in one tap.', stage: 'Support' },
    { icon: Users, title: 'Circle of Trust', copy: 'People you trust, on your terms.', stage: 'Grow' },
    { icon: Stethoscope, title: 'Professional support', copy: 'Reviewed help from trained people.', stage: 'Grow' },
  ],
  guardian: [
    { icon: Activity, title: 'Wellbeing pulse', copy: 'How the week went, without any conversation.' },
    { icon: TrendingUp, title: 'Mood trends', copy: 'Shared only with consent.' },
    { icon: BellRing, title: 'Safety alerts', copy: 'A clear signal, with next steps.' },
    { icon: MessageCircle, title: 'Reach out', copy: 'A gentle way to start the talk.' },
    { icon: BookOpenText, title: 'Parent coach', copy: 'Short guides on listening well.' },
    { icon: LockKeyhole, title: 'Consent first', copy: 'They decide, and can revoke anytime.' },
  ],
}

const stageChip: Record<Stage['label'], string> = {
  Detect: 'bg-cream text-brown-700',
  Support: 'bg-apricot-50 text-apricot-700',
  Grow: 'bg-sage-soft text-sage-deep',
}

const audiences: { key: Audience; label: string; short: string }[] = [
  { key: 'you', label: 'For you', short: 'For you' },
  { key: 'guardian', label: 'For parents & guardians', short: 'For guardians' },
]

export function FeaturesSection() {
  const [audience, setAudience] = useState<Audience>('you')

  return (
    <section id="features" className={cn(anchor, 'py-20 lg:py-28')}>
      <div className="container-lumify">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Features"
            title="Everything you need. Nothing you don’t."
            description="One for the person feeling it, one for the person helping."
          />
        </Reveal>

        <Reveal delay={80}>
          <div
            role="tablist"
            aria-label="Choose who the features are for"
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
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        <div id="features-panel" role="tabpanel" aria-labelledby={`tab-${audience}`} className="mt-10">
          <ul key={audience} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {features[audience].map((feature, index) => (
              <li key={feature.title} className="animate-fade-up" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="sheen group flex h-full items-start gap-4 rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:border-apricot-200 hover:shadow-lift">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset transition-all duration-300 ease-lumify group-hover:from-apricot-400 group-hover:to-apricot group-hover:text-white group-hover:shadow-apricot-glow">
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-brown-dark">{feature.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{feature.copy}</p>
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
                {audience === 'you' ? 'Your feelings. Your space. Your choice.' : 'Share the risk, not the private story.'}
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                {audience === 'you'
                  ? 'Lumify never shares your conversations unless you decide to.'
                  : 'Guardians see patterns and safety signals. Conversations stay private.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ Inclusive design ----------------------------- */

const inclusive: { icon: LucideIcon; title: string; copy: string; availability: Availability }[] = [
  {
    icon: AudioLines,
    title: 'Audio & speech mode',
    copy: 'Talk and listen, no screen needed.',
    availability: 'app',
  },
  {
    icon: Eye,
    title: 'Low vision & colour-blind friendly',
    copy: 'Larger text and high contrast.',
    availability: 'app',
  },
  {
    icon: Vibrate,
    title: 'Haptic feedback',
    copy: 'Feel being heard, through gentle vibration.',
    availability: 'companion',
  },
  {
    icon: Accessibility,
    title: 'Calm by default',
    copy: 'Reduced motion and a quiet, simple layout.',
    availability: 'app',
  },
]

export function InclusiveSection() {
  const { textSize, highContrast, reducedMotion, setTextSize, setHighContrast, setReducedMotion } =
    usePreferences()
  const toggles: { icon: LucideIcon; label: string; on: boolean; set: (v: boolean) => void }[] = [
    { icon: Type, label: 'Larger text', on: textSize === 'large', set: (v) => setTextSize(v ? 'large' : 'default') },
    { icon: Contrast, label: 'High contrast', on: highContrast, set: setHighContrast },
    { icon: Sparkles, label: 'Reduce motion', on: reducedMotion, set: setReducedMotion },
  ]

  return (
    <section id="accessibility" className={cn(anchor, 'relative overflow-hidden bg-cream/60 py-20 lg:py-28')}>
      <div className="container-lumify">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
          <div>
            <Reveal>
              <SectionHeading
                eyebrow="Inclusive by design"
                title="Built for everyone."
                description="Including people who are blind, low-vision or deaf."
              />
            </Reveal>

            <Reveal delay={100}>
              <div className="mt-9 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
                <p className="text-sm font-semibold text-brown-dark">Try it on this page</p>
                <p className="mt-1 text-[13px] text-ink-secondary">Saved on this device.</p>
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
              <Reveal as="li" key={item.title} delay={index * 80}>
                <div className="group h-full rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:border-brown-200 hover:shadow-lift">
                  <span className="flex items-start justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown-600 transition-all duration-300 group-hover:bg-brown group-hover:text-white group-hover:shadow-brown-glow">
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <AvailabilityTag value={item.availability} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-brown-dark">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{item.copy}</p>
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

const limits: { icon: LucideIcon; title: string; copy: string }[] = [
  { icon: Scale, title: 'Does not diagnose', copy: 'Patterns, never conditions.' },
  { icon: Shield, title: 'Does not prescribe', copy: 'No treatment or medication advice.' },
  { icon: UserRoundCheck, title: 'Does not replace professionals', copy: 'A first step, not the destination.' },
  { icon: HeartHandshake, title: 'Routes serious concerns', copy: 'Real risk goes to real people.' },
]

const sharing = [
  { shared: true, label: 'Wellbeing pulse & mood direction' },
  { shared: true, label: 'Safety alerts (no content attached)' },
  { shared: false, label: 'Conversation transcripts' },
  { shared: false, label: 'Journal entries' },
  { shared: false, label: 'Saved memories' },
]

const dataRights: { icon: LucideIcon; label: string }[] = [
  { icon: Eye, label: 'See everything' },
  { icon: Download, label: 'Export anytime' },
  { icon: Trash2, label: 'Erase your history' },
  { icon: LockKeyhole, label: 'Encrypted at rest' },
  { icon: Check, label: 'Clear, readable consent' },
  { icon: X, label: 'Never sold to advertisers' },
]

export function SafetySection() {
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
                eyebrow="Safety, privacy & ethics"
                title="AI should know its limits."
                description="Some moments need a person, not more AI. And your story stays yours."
              />
            </Reveal>

            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
              {limits.map((limit, index) => (
                <Reveal as="li" key={limit.title} delay={index * 70}>
                  <div className="h-full rounded-3xl border border-cream/15 bg-cream/[0.06] p-5 backdrop-blur-sm transition-all duration-300 ease-lumify hover:-translate-y-0.5 hover:border-custard/30 hover:bg-cream/[0.10]">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cream/[0.12] text-custard">
                      <limit.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-[15px] font-semibold text-cream">{limit.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-cream/70">{limit.copy}</p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>

          <Reveal delay={120} className="flex flex-col">
            <div className="rounded-[32px] border border-cream/15 bg-cream/[0.07] p-5 backdrop-blur-sm min-[380px]:p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-custard">What a guardian can see</p>
              <ul className="mt-5 divide-y divide-cream/10">
                {sharing.map((item) => (
                  <li key={item.label} className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                        item.shared ? 'bg-sage/30 text-[#cfe0c4]' : 'bg-cream/10 text-cream/60',
                      )}
                    >
                      {item.shared ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <span className={cn('min-w-0 flex-1 text-sm', item.shared ? 'text-cream' : 'text-cream/70')}>
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium',
                        item.shared ? 'bg-sage/25 text-[#cfe0c4]' : 'bg-cream/10 text-cream/60',
                      )}
                    >
                      {item.shared ? 'With consent' : 'Never'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <ul className="mt-4 grid gap-3 min-[380px]:grid-cols-2">
              {dataRights.map((right) => (
                <li
                  key={right.label}
                  className="flex items-center gap-2.5 rounded-2xl border border-cream/10 bg-cream/[0.05] px-4 py-3 text-sm text-cream/85"
                >
                  <right.icon className="h-4 w-4 shrink-0 text-custard" aria-hidden="true" />
                  {right.label}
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
            Some conversations should lead to a human.
          </p>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------ Impact & roadmap ----------------------------- */

const roadmap: { year: string; milestone: string; items: string[]; tone: string }[] = [
  {
    year: '2026',
    milestone: 'MVP Foundation',
    items: ['MVP development', 'Alpha pilot on campuses', 'Iteration from feedback', 'Partners & IP registration'],
    tone: 'bg-brown',
  },
  {
    year: '2027',
    milestone: 'National Soft Launch',
    items: ['Clinical validation', 'Early commercial launch', 'Mental health awareness campaign', 'B2B collaboration'],
    tone: 'bg-apricot',
  },
  {
    year: '2028',
    milestone: 'Gradual Expansion',
    items: ['Full national launch', 'Feature upgrades', 'Schools & communities', 'Preparing to go global'],
    tone: 'bg-sage',
  },
]

const sdgs = [
  { n: 3, title: 'Good health & well-being', tone: 'bg-[#4C9F38]' },
  { n: 4, title: 'Quality education', tone: 'bg-[#C5192D]' },
  { n: 10, title: 'Reduced inequalities', tone: 'bg-[#DD1367]' },
]

export function ImpactSection() {
  return (
    <section id="impact" className={cn(anchor, 'py-20 lg:py-28')}>
      <div className="container-lumify">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <Reveal>
              <SectionHeading
                eyebrow="Impact"
                title="Stronger minds for Indonesia Emas 2045."
                description="Our goal: one million people supported early, with a clinically validated ecosystem."
              />
            </Reveal>
            <Reveal delay={80}>
              <ul className="mt-8 flex flex-wrap gap-3">
                {sdgs.map((sdg) => (
                  <li
                    key={sdg.n}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-surface py-2 pl-2 pr-4 shadow-card"
                  >
                    <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl text-base font-bold text-white', sdg.tone)}>
                      {sdg.n}
                    </span>
                    <span className="text-[13px] font-semibold leading-tight text-brown-dark">
                      SDG {sdg.n}
                      <span className="block font-normal text-ink-muted">{sdg.title}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>

          </div>

          <div>
            <Reveal>
              <p className="eyebrow inline-flex items-center gap-2">
                <span className="h-px w-6 bg-apricot-300" aria-hidden="true" />
                Roadmap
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
                        Phase {index + 1} · {phase.milestone}
                      </p>
                    </div>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {phase.items.map((item, q) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-ink-secondary">
                          <span className="mt-0.5 shrink-0 rounded-md bg-muted px-1.5 text-[10.5px] font-semibold text-ink-muted tabular">
                            Q{q + 1}
                          </span>
                          {item}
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

const pathways: { icon: LucideIcon; title: string; copy: string }[] = [
  {
    icon: Users,
    title: 'Someone you trust',
    copy: 'Your Circle of Trust, one tap away.',
  },
  {
    icon: Stethoscope,
    title: 'A professional',
    copy: 'Psychologists and counsellors near you or online.',
  },
  {
    icon: PhoneCall,
    title: 'Crisis support',
    copy: 'Urgent? Lumify points you to real people.',
  },
]

const faqs = [
  {
    q: 'Does Lumify replace therapy?',
    a: 'No. Lumify is early support. It does not diagnose or treat, and it recommends a professional when needed.',
  },
  {
    q: 'What do Detect, Support and Grow mean?',
    a: 'Detect: notice how you feel. Support: get help in the moment. Grow: understand yourself and connect with people.',
  },
  {
    q: 'Do I need the Lumify Companion plush?',
    a: 'No. The app works on its own. The Companion plush is optional and still a prototype.',
  },
  {
    q: 'Can my parent read my conversations?',
    a: 'No. Guardians only see patterns and safety alerts, and only if you allow it.',
  },
  {
    q: 'What happens if I say something serious?',
    a: 'Lumify switches to safety mode and helps you reach someone you trust or a professional, without sharing what you said.',
  },
  {
    q: 'Is Lumify accessible for people with disabilities?',
    a: 'Yes. Talk instead of type, use larger text or high contrast, and feel haptic feedback on the Companion.',
  },
]

export function SupportSection() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="support" className={cn(anchor, 'bg-cream/60 py-20 lg:py-28')}>
      <div className="container-lumify">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Support"
            title="You never have to go through it alone."
            description="When you need more, Lumify helps you reach people."
          />
        </Reveal>

        <ul className="mt-12 grid gap-4 md:grid-cols-3 lg:gap-5">
          {pathways.map((pathway, index) => (
            <Reveal as="li" key={pathway.title} delay={index * 80}>
              <div className="h-full rounded-3xl border border-line bg-surface p-6 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-1 hover:border-apricot-200 hover:shadow-lift sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset">
                    <pathway.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-3xl leading-none text-apricot-300">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-brown-dark">{pathway.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{pathway.copy}</p>
              </div>
            </Reveal>
          ))}
        </ul>

        <div className="mt-16 grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <Reveal>
            <h3 className="heading-serif text-[30px] leading-tight sm:text-[36px]">Questions people ask first.</h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-secondary">
              Short answers before you start.
            </p>
            <AlertCard tone="urgent" icon={Shield} title="Lumify is not an emergency service" className="mt-8">
              If you or someone else is in immediate danger, contact local emergency services. In
              Indonesia, call 112, or reach the SEJIWA line on 119 extension 8.
            </AlertCard>
          </Reveal>

          <Reveal delay={100}>
            <ul className="space-y-3">
              {faqs.map((faq, index) => {
                const isOpen = open === index
                return (
                  <li
                    key={faq.q}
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
                        {faq.q}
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
                        <p className="px-5 pb-5 text-sm leading-relaxed text-ink-secondary sm:px-6">{faq.a}</p>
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
                A safe space where everyone feels heard, held, and ready to grow.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                You don&rsquo;t have to know what to say. Just start. Lumify will meet you there.
              </p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <ButtonLink to="/signup" size="lg" className="group">
                  Get started, it&rsquo;s free
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </ButtonLink>
                <ButtonLink to="/login" variant="outline" size="lg">
                  I already have an account
                </ButtonLink>
              </div>
              <p className="mt-8 inline-flex items-center gap-2 text-sm text-ink-muted">
                <ShieldCheck className="h-4 w-4 text-sage" aria-hidden="true" />
                Private by default. You choose what is remembered.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
