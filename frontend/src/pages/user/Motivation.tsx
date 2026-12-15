import { Link } from 'react-router-dom'
import { ArrowRight, NotebookPen, Sprout, Wind } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { DailyMotivation } from '../../components/dashboard/Wellbeing'
import { BreathingCircle } from '../../components/dashboard/Grounding'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { useAuth } from '../../context/AuthContext'
import { greeting } from '../../lib/format'
import type { Journal } from '../../api/schema'
import { useRemote } from '../connected/state'
import { RemoteState } from '../connected/shared'

const BLOOM_EVERY = 5

/** Daily Motivation: a gentle note, a one-minute breath and your growth so far. */
export default function MotivationPage() {
  const { user } = useAuth()
  const journals = useRemote<Journal[]>('/v1/journals', true)
  const count = journals.value?.length ?? 0
  const blooms = Math.floor(count / BLOOM_EVERY)
  const toNext = BLOOM_EVERY - (count % BLOOM_EVERY)

  return (
    <>
      <PageHeader
        eyebrow="Support · Daily motivation"
        title={`${greeting()}, ${user?.preferredName ?? 'there'}.`}
        description="Let’s take today one step at a time, together."
      />

      <DailyMotivation className="mb-5" />

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card padding="lg" className="text-center">
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-brown-dark">
            <Wind className="h-4 w-4 text-apricot" aria-hidden="true" />
            Take a 1-minute breath
          </p>
          <BreathingCircle minutes={1} />
        </Card>

        <Card padding="lg" className="flex flex-col">
          <RemoteState remote={journals} />
          <p className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
            <Sprout className="h-4 w-4 text-sage" aria-hidden="true" />
            Your resilience bloom
          </p>
          <div className="mt-4 flex flex-1 items-center gap-5">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage-soft">
              <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white" />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={`${((count % BLOOM_EVERY) / BLOOM_EVERY) * 100.5} 100.5`}
                  className="text-sage transition-all duration-700"
                />
              </svg>
              <LumifyBear pose={blooms > 0 ? 'happy' : 'cute'} className="w-14" />
            </div>
            <div>
              <p className="font-serif text-3xl text-brown-dark tabular">{count}</p>
              <p className="text-sm text-ink-secondary">reflections saved</p>
              <p className="mt-2 text-xs text-ink-muted">
                {blooms > 0 ? `${blooms} ${blooms === 1 ? 'bloom' : 'blooms'} so far · ` : ''}
                {toNext} more to your next bloom
              </p>
            </div>
          </div>
          <Link
            to="/app/user/journal"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brown transition-colors hover:text-apricot"
          >
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
            Write in your journal
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Card>
      </div>

      <p className="mt-8 text-center font-serif text-xl text-brown">You are exactly where you need to be.</p>
    </>
  )
}
