import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  BookOpenText,
  Check,
  Clock,
  Copy,
  Eye,
  HeartHandshake,
  LifeBuoy,
  MessageSquareQuote,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Alert, ContentItem } from '../../api/schema'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Progress, Tabs } from '../../components/ui/Controls'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { BreathingCircle } from '../../components/dashboard/Grounding'
import { readStorage } from '../../lib/storage'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import { guideId, guideRank, phrases, selfCare, signLevels, slotOf, slotTopic, starters, topics } from '../../content/guardian'
import type { CoachTopic } from '../../content/guardian'
import { RemoteState } from '../connected/shared'
import { useRemote } from '../connected/state'
import { ActivityPage } from '../user/Toolkit'
import { CrisisCard } from './Alerts'
import { isOpen } from './lib'

type Section = 'guides' | 'say' | 'signs' | 'care'

/** Same device-only history the step-by-step player writes to. */
const HISTORY_KEY = 'lumify.toolkit.history'

const topicIcon: Record<CoachTopic, LucideIcon> = {
  connect: HeartHandshake,
  notice: Eye,
  respond: LifeBuoy,
  care: Sparkles,
}

const topicTint: Record<CoachTopic, { card: string; icon: string }> = {
  connect: { card: 'from-apricot-100 via-apricot-50 to-surface', icon: 'bg-apricot-100 text-apricot-800' },
  notice: { card: 'from-custard-soft via-cream to-surface', icon: 'bg-custard-soft text-brown-dark' },
  respond: { card: 'from-terracotta-soft/70 via-apricot-50 to-surface', icon: 'bg-terracotta-soft text-terracotta-dark' },
  care: { card: 'from-sage-soft via-cream-tint to-surface', icon: 'bg-sage-soft text-sage-deep' },
}

export default function CoachRoute() {
  const { activityId } = useParams()
  return activityId ? <ActivityPage key={activityId} coach /> : <CoachHub />
}

function CoachHub() {
  const { t, locale } = useLang()
  const remote = useRemote<ContentItem[]>(`/v1/parent-coach?locale=${locale}`, true)
  const alerts = useRemote<Alert[]>('/v1/alerts', true)
  const [section, setSection] = useState<Section>('guides')
  const [history] = useState(() => readStorage<Record<string, { count: number; last: string }>>(HISTORY_KEY, {}))
  const [now] = useState(() => Date.now())
  const guides = useMemo(() => [...(remote.value ?? [])].sort((a, b) => guideRank(a.id) - guideRank(b.id)), [remote.value])
  const tried = guides.filter((g) => history[g.id]).length
  const hasOpenAlert = (alerts.value ?? []).some((a) => isOpen(a, now))

  // Start here: the alert guide when someone is waiting, otherwise the first guide not yet tried.
  const featured =
    (hasOpenAlert ? guides.find((g) => slotOf(g.id) === 'safety-alert') : undefined) ??
    guides.find((g) => !history[g.id]) ??
    guides[0]

  return (
    <>
      <PageHeader
        title={t('Parent Coach', 'Panduan Pendamping')}
        description={t(
          'Practical, bite-sized guidance for supporting a young person: what to notice, what to say, and what to do when they need you.',
          'Panduan praktis dan singkat untuk mendampingi anak muda: apa yang perlu diperhatikan, apa yang dikatakan, dan apa yang dilakukan saat ia membutuhkanmu.',
        )}
      />

      {/* Hero: featured guide + progress */}
      <div className="mb-6 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card padding="lg" className="relative overflow-hidden border-apricot-200/70 bg-gradient-to-br from-apricot-100 via-apricot-50 to-custard-soft">
          <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-surface/60 blur-3xl" />
          <LumifyBear pose="reading" className="pointer-events-none absolute -bottom-3 right-2 hidden w-44 sm:block lg:w-52" />
          <div className="relative sm:pr-48 lg:pr-56">
            <Badge tone={hasOpenAlert ? 'terracotta' : 'apricot'} dot pulse={hasOpenAlert}>
              {hasOpenAlert ? t('Recommended now', 'Disarankan sekarang') : t('Start here', 'Mulai dari sini')}
            </Badge>
            <RemoteState remote={remote} />
            {featured ? (
              <>
                <h2 className="mt-4 font-serif text-[26px] leading-tight text-brown-dark sm:text-[30px]">{featured.title}</h2>
                <p className="mt-2 line-clamp-2 max-w-lg text-sm leading-relaxed text-ink-secondary">{featured.steps[0]?.text}</p>
                <p className="mt-3 flex items-center gap-3 text-xs text-ink-muted">
                  <span>{t(`${featured.steps.length} steps`, `${featured.steps.length} langkah`)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {t(`~${minutes(featured)} min`, `~${minutes(featured)} menit`)}
                  </span>
                </p>
                <ButtonLink to={`/app/guardian/coach/${featured.id}`} className="mt-5">
                  <BookOpenText className="h-4 w-4" aria-hidden="true" />
                  {t('Start the guide', 'Mulai panduan')}
                </ButtonLink>
              </>
            ) : null}
          </div>
        </Card>
        <Card padding="lg">
          <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Your learning', 'Pembelajaranmu')}</p>
          <p className="mt-3 font-serif text-[40px] leading-none text-brown-dark">
            {tried}
            <span className="font-sans text-base font-medium text-ink-muted"> / {guides.length || '—'}</span>
          </p>
          <p className="mt-1 text-sm text-ink-secondary">{t('guides tried', 'panduan dicoba')}</p>
          <Progress value={tried} max={Math.max(1, guides.length)} tone="sage" className="mt-4" />
          <ul className="mt-5 grid grid-cols-2 gap-2">
            {topics.map((topic) => {
              const inTopic = guides.filter((g) => slotTopic[slotOf(g.id) ?? 'listening'] === topic.key)
              const Icon = topicIcon[topic.key]
              return (
                <li key={topic.key} className="flex items-center gap-2 rounded-2xl bg-muted/60 px-3 py-2">
                  <Icon className="h-4 w-4 shrink-0 text-brown" aria-hidden="true" />
                  <span className="min-w-0 truncate text-xs font-medium text-brown-dark">{t(topic.label)}</span>
                  <span className="ml-auto text-xs text-ink-muted">
                    {inTopic.filter((g) => history[g.id]).length}/{inTopic.length}
                  </span>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      <Tabs<Section>
        className="mb-6"
        value={section}
        onChange={setSection}
        tabs={[
          { value: 'guides', label: t('Step-by-step guides', 'Panduan langkah demi langkah'), count: guides.length },
          { value: 'say', label: t('What to say', 'Apa yang dikatakan') },
          { value: 'signs', label: t('Warning signs', 'Tanda peringatan') },
          { value: 'care', label: t('Care for yourself', 'Rawat dirimu') },
        ]}
      />

      {section === 'guides' ? <GuideList guides={guides} history={history} /> : null}
      {section === 'say' ? <WhatToSay /> : null}
      {section === 'signs' ? <WarningSigns /> : null}
      {section === 'care' ? <SelfCare /> : null}

      <p className="mt-8 text-xs leading-relaxed text-ink-muted">
        {t(
          'Parent Coach offers general, non-clinical guidance. It does not replace a counsellor, psychologist or doctor.',
          'Panduan Pendamping berisi arahan umum, bukan klinis. Tidak menggantikan konselor, psikolog, atau dokter.',
        )}
      </p>
    </>
  )
}

const minutes = (g: ContentItem) => Math.max(1, Math.round(g.steps.reduce((s, step) => s + step.duration_seconds, 0) / 60))

function GuideList({ guides, history }: { guides: ContentItem[]; history: Record<string, { count: number; last: string }> }) {
  const { t } = useLang()
  const groups = topics
    .map((topic) => ({ topic, items: guides.filter((g) => slotTopic[slotOf(g.id) ?? 'listening'] === topic.key) }))
    .filter((g) => g.items.length)
  return (
    <div className="space-y-8">
      {groups.map(({ topic, items }) => {
        const Icon = topicIcon[topic.key]
        const tint = topicTint[topic.key]
        return (
          <section key={topic.key}>
            <div className="mb-3 flex items-center gap-3">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', tint.icon)}>
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold tracking-headline text-brown-dark">{t(topic.label)}</h2>
                <p className="text-sm text-ink-secondary">{t(topic.blurb)}</p>
              </div>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((g, i) => {
                const done = history[g.id]
                return (
                  <li key={g.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}>
                    <Link
                      to={`/app/guardian/coach/${g.id}`}
                      className={cn(
                        'group flex h-full flex-col rounded-3xl border border-line bg-gradient-to-br p-5 shadow-card transition-all duration-300 ease-lumify',
                        'hover:-translate-y-1 hover:border-apricot-300 hover:shadow-lift focus-visible:-translate-y-1 focus-visible:border-apricot-300',
                        tint.card,
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-semibold leading-snug text-brown-dark">{g.title}</h3>
                        {done ? (
                          <Badge tone="sage" icon={<Check className="h-3 w-3" aria-hidden="true" />}>
                            {t('Tried', 'Dicoba')}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-secondary">{g.steps[0]?.text}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-xs text-ink-muted">
                        <span className="flex items-center gap-3">
                          <span>{t(`${g.steps.length} steps`, `${g.steps.length} langkah`)}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />~{minutes(g)} {t('min', 'mnt')}
                          </span>
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-brown shadow-soft transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-apricot group-hover:text-white">
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function WhatToSay() {
  const { t } = useLang()
  const [copied, setCopied] = useState('')
  const copy = (text: string) => void navigator.clipboard?.writeText(text).then(() => setCopied(text))
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <ul className="grid gap-4 md:grid-cols-2">
        {phrases.map((p) => (
          <li key={p.situation.en}>
            <Card padding="md" className="h-full">
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t(p.situation)}</p>
              <div className="mt-3 space-y-2">
                <p className="flex gap-2 rounded-2xl bg-terracotta-soft/60 p-3 text-sm text-terracotta-dark">
                  <X className="mt-0.5 h-4 w-4 shrink-0" aria-label={t('Avoid', 'Hindari')} />
                  <span className="line-through decoration-terracotta/40">{t(p.avoid)}</span>
                </p>
                <p className="flex gap-2 rounded-2xl bg-sage-soft p-3 text-sm font-medium text-sage-deep">
                  <ThumbsUp className="mt-0.5 h-4 w-4 shrink-0" aria-label={t('Try', 'Coba')} />
                  <span>{t(p.try)}</span>
                </p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-secondary">{t(p.why)}</p>
            </Card>
          </li>
        ))}
      </ul>
      <Card padding="lg" className="xl:sticky xl:top-24">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
          <MessageSquareQuote className="h-4 w-4 text-apricot-700" aria-hidden="true" />
          {t('Conversation starters', 'Pembuka obrolan')}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">{t('Open questions that invite more than a yes or no.', 'Pertanyaan terbuka yang mengundang lebih dari ya atau tidak.')}</p>
        <ul className="mt-4 space-y-2">
          {starters.map((s) => {
            const text = t(s)
            return (
              <li key={s.en}>
                <button
                  type="button"
                  onClick={() => copy(text)}
                  className="group flex w-full items-start gap-2 rounded-2xl border border-line bg-surface p-3 text-left text-sm leading-relaxed text-ink transition hover:border-apricot-300"
                >
                  <span className="flex-1">{text}</span>
                  {copied === text ? (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-label={t('Copied', 'Tersalin')} />
                  ) : (
                    <Copy className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint group-hover:text-brown" aria-label={t('Copy', 'Salin')} />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}

const levelTone = {
  watch: { card: 'border-sage/30 bg-sage-soft/50', badge: 'sage' as const, dot: 'bg-sage' },
  talk: { card: 'border-amber/30 bg-amber-soft/50', badge: 'amber' as const, dot: 'bg-amber' },
  act: { card: 'border-terracotta/30 bg-terracotta-soft/60', badge: 'terracotta' as const, dot: 'bg-terracotta' },
}

function WarningSigns() {
  const { t, lang } = useLang()
  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        {signLevels.map((level, i) => {
          const tone = levelTone[level.key]
          return (
            <Card key={level.key} padding="lg" className={cn('flex flex-col', tone.card)}>
              <div className="flex items-center justify-between gap-2">
                <Badge tone={tone.badge} dot>
                  {t(`Level ${i + 1}`, `Tingkat ${i + 1}`)}
                </Badge>
              </div>
              <h2 className="mt-3 text-lg font-semibold tracking-headline text-brown-dark">{t(level.label)}</h2>
              <p className="mt-1 text-sm text-ink-secondary">{t(level.action)}</p>
              <ul className="mt-4 flex-1 space-y-2">
                {level.signs.map((s) => (
                  <li key={s.en} className="flex gap-2 text-sm leading-relaxed text-ink">
                    <span className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', tone.dot)} aria-hidden="true" />
                    {t(s)}
                  </li>
                ))}
              </ul>
              <Link
                to={`/app/guardian/coach/${guideId(level.key === 'act' ? 'ask-self-harm' : level.key === 'talk' ? 'gentle-check-in' : 'warning-signs', lang)}`}
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-apricot-700 hover:underline"
              >
                {level.key === 'act'
                  ? t('How to ask about self-harm', 'Cara bertanya tentang menyakiti diri')
                  : level.key === 'talk'
                    ? t('Start a gentle check-in', 'Mulai sapaan lembut')
                    : t('Noticing early signs', 'Mengenali tanda awal')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Card>
          )
        })}
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <CrisisCard />
        <Card padding="lg">
          <h2 className="text-[15px] font-semibold text-brown-dark">{t('Trust the trend, not one day', 'Percayai tren, bukan satu hari')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            {t(
              'Everyone has heavy days. What matters is a change that lasts two weeks or more, or any talk of self-harm. The shared mood trend on your home page helps you see the difference.',
              'Semua orang punya hari berat. Yang penting adalah perubahan yang bertahan dua minggu atau lebih, atau ucapan tentang menyakiti diri. Tren mood yang dibagikan di beranda membantumu melihat bedanya.',
            )}
          </p>
          <ButtonLink to="/app/guardian" variant="secondary" size="sm" className="mt-4">
            {t('See the mood trend', 'Lihat tren mood')}
          </ButtonLink>
        </Card>
      </div>
    </div>
  )
}

function SelfCare() {
  const { t, lang } = useLang()
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <ul className="grid gap-4 sm:grid-cols-2">
          {selfCare.map((c) => (
            <li key={c.title.en}>
              <Card padding="md" className="h-full border-sage/25 bg-gradient-to-br from-sage-soft/70 via-surface to-surface">
                <h3 className="text-base font-semibold text-brown-dark">{t(c.title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{t(c.text)}</p>
              </Card>
            </li>
          ))}
        </ul>
        <Link
          to={`/app/guardian/coach/${guideId('self-care', lang)}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-apricot-700 hover:underline"
        >
          {t('Guide: looking after yourself as a guardian', 'Panduan: merawat diri sebagai pendamping')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <Card padding="lg" className="text-center">
        <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('One calm minute', 'Satu menit tenang')}</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-ink-secondary">
          {t('Before a hard conversation, breathe with the circle: in 4, hold 4, out 6.', 'Sebelum obrolan sulit, bernapaslah mengikuti lingkaran: tarik 4, tahan 4, hembuskan 6.')}
        </p>
        <div className="mt-4">
          <BreathingCircle minutes={1} />
        </div>
      </Card>
    </div>
  )
}
