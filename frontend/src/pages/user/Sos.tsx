import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HeartHandshake, MessageCircle, PhoneCall, Users, Wind, Hand } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { BreathingCircle, GroundingSteps } from '../../components/dashboard/Grounding'
import { cn } from '../../lib/cn'

type Mode = 'help' | 'breathe' | 'ground'

const modes: { key: Mode; label: string; icon: typeof PhoneCall }[] = [
  { key: 'help', label: 'Emergency help', icon: PhoneCall },
  { key: 'breathe', label: 'Breathing', icon: Wind },
  { key: 'ground', label: 'Grounding', icon: Hand },
]

/** SOS Panic Protocol: three calm options, one tap each. */
export default function SosPage() {
  const [mode, setMode] = useState<Mode>('help')
  return (
    <>
      <PageHeader
        eyebrow="Support · SOS"
        title="You are not alone."
        description="Choose what you need right now. Take it one breath at a time."
      />

      <div
        role="tablist"
        aria-label="SOS options"
        className="mb-6 flex w-full max-w-xl rounded-2xl border border-line bg-muted p-1.5 shadow-inset"
      >
        {modes.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={mode === item.key}
            onClick={() => setMode(item.key)}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300 ease-lumify',
              mode === item.key ? 'bg-surface text-brown-dark shadow-soft' : 'text-ink-secondary hover:text-brown-dark',
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden="true" />
            <span className="hidden min-[420px]:inline">{item.label}</span>
          </button>
        ))}
      </div>

      <div key={mode} className="animate-fade-up">
        {mode === 'help' ? (
          <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            <Card padding="lg" className="flex flex-col items-center text-center">
              <a
                href="tel:112"
                className="group relative mt-2 flex h-44 w-44 flex-col items-center justify-center rounded-full bg-gradient-to-b from-terracotta to-terracotta-dark text-white shadow-[0_12px_36px_rgba(181,101,79,0.4)] transition-transform duration-300 hover:scale-[1.03]"
              >
                <span className="absolute inset-0 animate-ring-out rounded-full bg-terracotta/40" aria-hidden="true" />
                <PhoneCall className="relative h-9 w-9" aria-hidden="true" />
                <span className="relative mt-2 text-lg font-bold">Call 112</span>
                <span className="relative text-xs text-white/80">Emergency, Indonesia</span>
              </a>
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink-secondary">
                If you or someone else may be in danger, call now or go to the nearest hospital.
              </p>
            </Card>

            <div className="space-y-3">
              <a
                href="tel:119"
                className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-apricot-300 hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-apricot-50 text-apricot-700">
                  <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-brown-dark">SEJIWA · 119 ext. 8</span>
                  <span className="block text-sm text-ink-secondary">Mental health support line</span>
                </span>
              </a>
              <Link
                to="/app/user/circle"
                className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-sage hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage-deep">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-brown-dark">Someone you trust</span>
                  <span className="block text-sm text-ink-secondary">Reach your Circle of Trust</span>
                </span>
              </Link>
              <Link
                to="/app/user/lumify"
                className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brown-300 hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-brown-dark">Talk to Lumify</span>
                  <span className="block text-sm text-ink-secondary">A calm voice, right now</span>
                </span>
              </Link>
              <div className="rounded-3xl bg-cream/80 p-5 text-sm text-brown">
                <p className="font-semibold text-brown-dark">Quick tips</p>
                <ul className="mt-2 space-y-1.5">
                  <li>· Breathe slowly. Let the out-breath be longer.</li>
                  <li>· Feel your feet on the floor.</li>
                  <li>· This feeling will pass.</li>
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        {mode === 'breathe' ? (
          <Card padding="lg" className="mx-auto max-w-xl text-center">
            <p className="text-sm text-ink-secondary">In for 4, hold for 4, out for 6. Follow the circle.</p>
            <BreathingCircle minutes={1} />
          </Card>
        ) : null}

        {mode === 'ground' ? (
          <Card padding="lg" className="mx-auto max-w-2xl">
            <h2 className="text-lg font-semibold text-brown-dark">Grounding 5-4-3-2-1</h2>
            <p className="mb-5 mt-1 text-sm text-ink-secondary">Use your senses to come back to now.</p>
            <GroundingSteps />
          </Card>
        ) : null}
      </div>

      <p className="mt-8 text-xs leading-relaxed text-ink-muted">
        Lumify is not an emergency service and does not contact anyone for you from this page.
      </p>
    </>
  )
}
