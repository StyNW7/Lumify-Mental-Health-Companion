import { Link } from 'react-router-dom'
import { BookHeart, Brain, Clock3, CloudMoon, Map, MapPin, ShieldCheck, UsersRound, Wind } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { LumifyBear } from '../../components/ui/LumifyBear'

const rooms = [
  { icon: Brain, name: 'Academic burnout', about: 'For study pressure and deadlines.' },
  { icon: CloudMoon, name: 'Late-night anxiety', about: 'When thoughts get loud at 3 AM.' },
  { icon: UsersRound, name: 'Navigating loneliness', about: 'Connect with others who feel alone.' },
  { icon: Clock3, name: 'Stress & overwhelm', about: 'Managing everyday pressure.' },
  { icon: Wind, name: 'Mindfulness practice', about: 'Share calm techniques that help.' },
  { icon: BookHeart, name: 'Small wins', about: 'Celebrate progress, however small.' },
]

/**
 * Grow · Community and MoodMap. Both need moderation and aggregation services
 * that are not live yet, so this page previews them honestly: no fake members,
 * messages or map data.
 */
export default function CommunityPage() {
  return (
    <>
      <PageHeader
        eyebrow="Grow · Community"
        title="You are not the only one."
        description="Anonymous, moderated support rooms and a mood map are on the way."
        action={<Badge tone="apricot">Coming soon</Badge>}
      />

      <section aria-labelledby="rooms" className="mb-8">
        <h2 id="rooms" className="rule-accent mb-4 text-[17px] font-semibold tracking-headline text-brown-dark">
          Support rooms
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room) => (
            <li key={room.name}>
              <Card padding="lg" className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown">
                  <room.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-semibold text-brown-dark">{room.name}</p>
                <p className="mt-1 text-sm text-ink-secondary">{room.about}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card padding="lg" tone="cream" className="relative overflow-hidden">
          <Map className="h-6 w-6 text-apricot-700" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-brown-dark">MoodMap</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
            See how people feel across Indonesia, anonymised and grouped by area, plus nearby
            mental health services.
          </p>
          <div className="dot-grid relative mt-5 flex h-32 items-center justify-center rounded-2xl border border-line bg-surface/70">
            <span className="relative flex gap-6" aria-hidden="true">
              <MapPin className="h-6 w-6 animate-float text-sage" />
              <MapPin className="h-6 w-6 animate-float text-apricot [animation-delay:-2s]" />
              <MapPin className="h-6 w-6 animate-float text-brown-soft [animation-delay:-4s]" />
            </span>
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col">
          <ShieldCheck className="h-6 w-6 text-sage" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-brown-dark">Safe by design</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            <li>· Anonymous names. Your identity stays protected.</li>
            <li>· Moderated around the clock. Be kind.</li>
            <li>· Serious risk is routed to real people.</li>
          </ul>
          <div className="mt-auto flex items-center gap-4 pt-6">
            <LumifyBear pose="excited" className="w-16" />
            <p className="text-sm text-brown">
              Until then, your{' '}
              <Link to="/app/user/circle" className="font-semibold underline decoration-apricot/50 underline-offset-4 hover:text-apricot">
                Circle of Trust
              </Link>{' '}
              is one tap away.
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
