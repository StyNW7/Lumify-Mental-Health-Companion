import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Check,
  ChevronLeft,
  Clock,
  Feather,
  Leaf,
  ListChecks,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Toggle } from '../../components/ui/Controls'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { HoneyJar, SPOONS_PER_JAR, honeyFrom } from '../../components/dashboard/HoneyJar'
import { Garden, Leaves } from '../../components/ui/Leaves'
import { BreathingCircle, GroundingSteps } from '../../components/dashboard/Grounding'
import { RemoteState } from '../connected/shared'
import { useRemote, words } from '../connected/state'
import { readStorage, writeStorage } from '../../lib/storage'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import type { ContentItem, ContentStep } from '../../api/schema'

type Kind = ContentItem['kind']

/** One activity, whether it ships with the app or comes from reviewed content. */
interface Activity {
  id: string
  kind: Kind
  title: string
  blurb: string
  steps: ContentStep[]
  builtIn?: 'breathe' | 'senses'
}

const kindMeta: Record<Kind, { icon: LucideIcon; tint: string; iconTone: string }> = {
  breathing: { icon: Wind, tint: 'from-sage-soft via-cream-tint to-surface', iconTone: 'bg-sage-soft text-sage-deep' },
  grounding: { icon: Anchor, tint: 'from-apricot-100 via-apricot-50 to-surface', iconTone: 'bg-apricot-100 text-apricot-800' },
  reflection: { icon: Feather, tint: 'from-custard-soft via-cream to-surface', iconTone: 'bg-custard-soft text-brown-dark' },
  activity: { icon: Leaf, tint: 'from-terracotta-soft/70 via-apricot-50 to-surface', iconTone: 'bg-terracotta-soft text-terracotta-dark' },
  coach: { icon: BookOpenText, tint: 'from-cream via-cream-tint to-surface', iconTone: 'bg-cream text-brown-dark' },
  safety: { icon: ShieldCheck, tint: 'from-sage-soft via-cream-tint to-surface', iconTone: 'bg-sage-soft text-sage-deep' },
}

const builtIns: { id: 'breathe' | 'senses'; kind: Kind; title: Text; blurb: Text; minutes: number }[] = [
  {
    id: 'breathe',
    kind: 'breathing',
    title: { en: 'Breathe with me', id: 'Bernapas bersamaku' },
    blurb: { en: 'In 4, hold 4, out 6. Follow the circle for one minute.', id: 'Tarik 4, tahan 4, hembuskan 6. Ikuti lingkaran selama satu menit.' },
    minutes: 1,
  },
  {
    id: 'senses',
    kind: 'grounding',
    title: { en: '5-4-3-2-1 senses', id: 'Indra 5-4-3-2-1' },
    blurb: { en: 'Come back to the present, one sense at a time.', id: 'Kembali ke saat ini, satu indra demi satu indra.' },
    minutes: 2,
  },
]

/* ---------- Completion history (kept on this device only) ---------- */

const HISTORY_KEY = 'lumify.toolkit.history'
type History = Record<string, { count: number; last: string }>

function useHistory() {
  const [history, setHistory] = useState<History>(() => readStorage<History>(HISTORY_KEY, {}))
  const record = useCallback((id: string) => {
    setHistory((current) => {
      const next = { ...current, [id]: { count: (current[id]?.count ?? 0) + 1, last: new Date().toISOString() } }
      writeStorage(HISTORY_KEY, next)
      return next
    })
  }, [])
  return { history, record }
}

/** Every activity ever finished, counting repeats. Only ever goes up. */
const totalDone = (history: History) => Object.values(history).reduce((sum, h) => sum + h.count, 0)

const totalSeconds = (steps: ContentStep[]) => steps.reduce((sum, s) => sum + Math.max(0, s.duration_seconds), 0)

function useDuration() {
  const { t } = useLang()
  return (seconds: number) => {
    if (seconds <= 0) return t('At your pace', 'Sesuai ritmemu')
    if (seconds < 60) return t(`${seconds} sec`, `${seconds} detik`)
    const minutes = Math.round(seconds / 60)
    return t(`~${minutes} min`, `~${minutes} menit`)
  }
}

function useLastDone() {
  const { t, locale } = useLang()
  return (iso: string) => {
    const then = new Date(iso)
    const today = new Date()
    if (then.toDateString() === today.toDateString()) return t('today', 'hari ini')
    return then.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  }
}

/* Activities from the server, minus the 5-4-3-2-1 script the built-in already covers. */
function useActivities(coach: boolean) {
  const { t, locale } = useLang()
  const remote = useRemote<ContentItem[]>(`${coach ? '/v1/parent-coach' : '/v1/toolkit'}?locale=${locale}`, true)
  const activities = useMemo<Activity[]>(() => {
    const fromServer = (remote.value ?? [])
      .filter((c) => !(c.kind === 'grounding' && c.title.includes('5-4-3-2-1')))
      .map((c) => ({
        id: c.id,
        kind: c.kind,
        title: c.title,
        blurb: c.steps[0]?.text ?? '',
        steps: c.steps,
      }))
    if (coach) return fromServer
    const local: Activity[] = builtIns.map((b) => ({
      id: b.id,
      kind: b.kind,
      title: t(b.title),
      blurb: t(b.blurb),
      steps: [{ text: t(b.blurb), duration_seconds: b.minutes * 60, audio_url: null }],
      builtIn: b.id,
    }))
    return [...local, ...fromServer]
  }, [remote.value, coach, t])
  return { remote, activities }
}

/* ---------------------------------- Hub ---------------------------------- */

export function ToolkitHub({ coach = false }: { coach?: boolean }) {
  const { t } = useLang()
  const { remote, activities } = useActivities(coach)
  const { history } = useHistory()
  const duration = useDuration()
  const lastDone = useLastDone()
  const [filter, setFilter] = useState<Kind | 'all'>('all')
  const base = coach ? '/app/guardian/coach' : '/app/user/toolkit'

  const kinds = Array.from(new Set(activities.map((a) => a.kind)))
  const shown = filter === 'all' ? activities : activities.filter((a) => a.kind === filter)
  const doneCount = activities.filter((a) => history[a.id]).length

  return (
    <>
      <PageHeader
        title={coach ? t('Parent coach', 'Panduan pendamping') : t('Grounding & breathing', 'Grounding & napas')}
        description={
          coach
            ? t('Short guides for listening and supporting someone. Pick one and go through it step by step.', 'Panduan singkat untuk mendengar dan mendukung seseorang. Pilih satu dan jalani langkah demi langkah.')
            : t('Pick one short exercise. Each opens on its own page and walks you through it step by step.', 'Pilih satu latihan singkat. Tiap latihan terbuka di halamannya sendiri dan memandumu langkah demi langkah.')
        }
      />

      <div className={cn('grid gap-5', !coach && 'lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]')}>
      <div className="min-w-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {kinds.length > 1 ? (
          <div className="no-scrollbar -mx-1 flex max-w-full gap-2 overflow-x-auto px-1 py-0.5" role="group" aria-label={t('Filter activities', 'Saring aktivitas')}>
            {(['all', ...kinds] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={cn(
                  'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ease-lumify',
                  filter === k
                    ? 'border-brown bg-brown text-cream shadow-soft'
                    : 'border-line bg-surface text-ink-secondary hover:border-apricot-300 hover:text-brown-dark',
                )}
              >
                {k === 'all' ? t('All', 'Semua') : words(k)}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        {activities.length ? (
          <p className="text-xs font-medium text-ink-muted">
            <ListChecks className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
            {t(`${doneCount} of ${activities.length} tried`, `${doneCount} dari ${activities.length} sudah dicoba`)}
          </p>
        ) : null}
      </div>

      <RemoteState remote={remote} empty={!remote.loading && !activities.length} />

      <ul className={cn('grid gap-4 sm:grid-cols-2', coach && 'xl:grid-cols-3')}>
        {shown.map((activity, index) => {
          const meta = kindMeta[activity.kind]
          const Icon = meta.icon
          const record = history[activity.id]
          const seconds = activity.builtIn
            ? builtIns.find((b) => b.id === activity.builtIn)!.minutes * 60
            : totalSeconds(activity.steps)
          return (
            <li key={activity.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
              <Link
                to={`${base}/${activity.id}`}
                className={cn(
                  'group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-gradient-to-br p-4 shadow-card sm:p-5 transition-all duration-300 ease-lumify',
                  'hover:-translate-y-1 hover:border-apricot-300 hover:shadow-lift focus-visible:-translate-y-1 focus-visible:border-apricot-300',
                  meta.tint,
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={cn('flex h-10 w-10 items-center justify-center rounded-2xl transition-transform duration-300 ease-lumify group-hover:scale-110 sm:h-11 sm:w-11', meta.iconTone)}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {record ? (
                    <Badge tone="sage" icon={<Check className="h-3 w-3" aria-hidden="true" />}>
                      {t(`Done ${record.count}×`, `Selesai ${record.count}×`)}
                    </Badge>
                  ) : activity.builtIn ? (
                    <Badge tone="apricot">{t('Quick start', 'Mulai cepat')}</Badge>
                  ) : null}
                </div>
                <h2 className="mt-3 text-base font-semibold leading-snug text-brown-dark sm:mt-4 sm:text-[17px]">{activity.title}</h2>
                <p className="mt-1.5 line-clamp-1 flex-1 text-sm leading-relaxed text-ink-secondary sm:line-clamp-2">{activity.blurb}</p>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/70 pt-3 text-xs text-ink-muted sm:mt-4 sm:pt-3.5">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold uppercase tracking-[0.08em] text-brown-soft">{words(activity.kind)}</span>
                    {!activity.builtIn ? (
                      <span>{t(`${activity.steps.length} steps`, `${activity.steps.length} langkah`)}</span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {duration(seconds)}
                    </span>
                    {record ? <span>{t('Last', 'Terakhir')} {lastDone(record.last)}</span> : null}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-brown shadow-soft transition-all duration-300 ease-lumify group-hover:translate-x-0.5 group-hover:bg-apricot group-hover:text-white">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
      </div>
      {!coach ? <HoneyCard total={totalDone(history)} /> : null}
      </div>
    </>
  )
}

/* -------------------------------- Activity -------------------------------- */

export function ActivityPage({ coach = false }: { coach?: boolean }) {
  const { activityId = '' } = useParams()
  const { t } = useLang()
  const { remote, activities } = useActivities(coach)
  const { history, record } = useHistory()
  const duration = useDuration()
  const base = coach ? '/app/guardian/coach' : '/app/user/toolkit'
  const activity = activities.find((a) => a.id === activityId)
  const [finished, setFinished] = useState(false)
  const [run, setRun] = useState(0)

  const complete = () => {
    setFinished(true)
    record(activityId)
  }

  const back = (
    <Link
      to={base}
      className="mb-5 inline-flex items-center gap-1.5 rounded-xl py-1 pr-2 text-sm font-semibold text-brown transition-colors hover:text-apricot-700"
    >
      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      {coach ? t('All guides', 'Semua panduan') : t('All activities', 'Semua aktivitas')}
    </Link>
  )

  if (!activity) {
    const builtIn = builtIns.some((b) => b.id === activityId)
    return (
      <>
        {back}
        {remote.loading && !builtIn ? (
          <RemoteState remote={remote} />
        ) : (
          <Card padding="lg" className="flex flex-col items-center py-12 text-center">
            <LumifyBear pose="thinking" className="w-20" />
            <h1 className="mt-4 text-xl font-semibold text-brown-dark">{t('This activity is not available', 'Aktivitas ini tidak tersedia')}</h1>
            <p className="mt-2 max-w-md text-sm text-ink-secondary">
              {t('It may have been updated, or it is not offered in the language you chose. Pick another one from the list.', 'Mungkin sudah diperbarui, atau tidak tersedia dalam bahasa yang kamu pilih. Pilih aktivitas lain dari daftar.')}
            </p>
            <ButtonLink to={base} className="mt-6">
              {coach ? t('See all guides', 'Lihat semua panduan') : t('See all activities', 'Lihat semua aktivitas')}
            </ButtonLink>
          </Card>
        )}
      </>
    )
  }

  const meta = kindMeta[activity.kind]
  const Icon = meta.icon
  const seconds = activity.builtIn
    ? builtIns.find((b) => b.id === activity.builtIn)!.minutes * 60
    : totalSeconds(activity.steps)

  return (
    <>
      {back}
      <Card padding="none" className={cn('relative mb-5 overflow-hidden bg-gradient-to-br', meta.tint)}>
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:p-7">
          <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl', meta.iconTone)}>
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">{words(activity.kind)}</p>
            <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-headline text-brown-dark sm:text-[30px]">{activity.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-secondary">
              {!activity.builtIn ? (
                <span className="inline-flex items-center gap-1.5">
                  <ListChecks className="h-4 w-4" aria-hidden="true" />
                  {t(`${activity.steps.length} steps`, `${activity.steps.length} langkah`)}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" aria-hidden="true" />
                {duration(seconds)}
              </span>
            </p>
          </div>
        </div>
      </Card>

      {finished ? (
        <Finished
          coach={coach}
          base={base}
          total={totalDone(history)}
          onAgain={() => {
            setFinished(false)
            setRun((n) => n + 1)
          }}
        />
      ) : activity.builtIn === 'breathe' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Card padding="lg" className="flex flex-col items-center justify-center text-center">
            <p className="text-sm text-ink-secondary">{activity.blurb}</p>
            <BreathingCircle key={run} minutes={1} onFinish={complete} />
            <p className="mt-2 text-xs text-ink-muted">{t('Breathe in as the circle grows, out as it shrinks. Stop any time.', 'Tarik napas saat lingkaran membesar, hembuskan saat mengecil. Berhenti kapan saja.')}</p>
          </Card>
          <ScenePanel kind={activity.kind} tint={meta.tint} />
        </div>
      ) : activity.builtIn === 'senses' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Card padding="lg" className="flex flex-col justify-center">
            <GroundingSteps key={run} onFinish={complete} />
          </Card>
          <ScenePanel kind={activity.kind} tint={meta.tint} />
        </div>
      ) : (
        <StepPlayer key={`${activity.id}:${run}`} activity={activity} onComplete={complete} />
      )}
    </>
  )
}

/** The honey jar on the hub: fills a spoonful per finished activity, full jars go on the shelf. */
function HoneyCard({ total }: { total: number }) {
  const { t } = useLang()
  const { full, spoons, level } = honeyFrom(total)
  const shelf = Math.min(full, 8)
  return (
    <aside className="order-first lg:order-none">
      <Card padding="none" className="overflow-hidden bg-gradient-to-b from-amber-soft/70 via-cream to-surface lg:sticky lg:top-24">
        <div className="flex flex-col sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
        <div className="shrink-0 sm:w-64 lg:w-auto">
        <div className="p-6 pb-0 sm:hidden lg:block">
          <h2 className="text-[17px] font-semibold text-brown-dark">{t('Your honey jar', 'Toples madumu')}</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
            {total === 0
              ? t('Each activity you finish adds a spoonful of honey. Five spoonfuls fill a jar.', 'Setiap aktivitas yang kamu selesaikan menambah satu sendok madu. Lima sendok mengisi satu toples.')
              : t('Every activity you finish adds a spoonful. Your honey never runs out.', 'Setiap aktivitas yang selesai menambah satu sendok. Madumu tidak akan pernah berkurang.')}
          </p>
        </div>

        <div className="relative flex items-end justify-center gap-1 px-6 pt-5 sm:pb-5 lg:pb-0">
          <LumifyBear pose={total === 0 ? 'wave' : spoons === 0 ? 'excited' : 'love'} scale={0.5} className="relative z-10 -mr-6 mb-1" />
          <HoneyJar level={level} className="w-44 max-w-[58%] sm:w-32 lg:w-44" />
        </div>
        </div>

        <div className="min-w-0 flex-1 px-6 pb-6 pt-4 sm:pl-0 sm:pt-6 lg:pl-6 lg:pt-4">
          <div className="mb-4 hidden sm:block lg:hidden">
            <h2 className="text-[17px] font-semibold text-brown-dark">{t('Your honey jar', 'Toples madumu')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
              {t('Each activity you finish adds a spoonful of honey. Five spoonfuls fill a jar.', 'Setiap aktivitas yang kamu selesaikan menambah satu sendok madu. Lima sendok mengisi satu toples.')}
            </p>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-sm font-semibold text-brown-dark">{t('This jar', 'Toples ini')}</p>
            <p className="font-serif text-2xl text-brown-dark tabular">
              {spoons}
              <span className="text-base text-ink-muted">/{SPOONS_PER_JAR}</span>
            </p>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5" role="img" aria-label={t(`${spoons} of ${SPOONS_PER_JAR} spoonfuls in this jar`, `${spoons} dari ${SPOONS_PER_JAR} sendok di toples ini`)}>
            {Array.from({ length: SPOONS_PER_JAR }, (_, i) => (
              <span
                key={i}
                className={cn('h-2.5 rounded-full transition-colors duration-500', i < spoons ? 'bg-gradient-to-r from-[#F2C14E] to-[#D9892B]' : 'bg-line')}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            {spoons === 0 && total > 0
              ? t('A fresh jar, ready to fill.', 'Toples baru, siap diisi.')
              : t(`${SPOONS_PER_JAR - spoons} more to fill this jar.`, `${SPOONS_PER_JAR - spoons} lagi untuk memenuhi toples ini.`)}
          </p>

          <div className="mt-5 rounded-2xl bg-surface/70 p-4">
            <p className="text-xs font-semibold text-brown-dark">{t('Your shelf', 'Rakmu')}</p>
            {full > 0 ? (
              <>
                <div className="mt-2 flex flex-wrap items-end gap-1" aria-hidden="true">
                  {Array.from({ length: shelf }, (_, i) => (
                    <HoneyJar key={i} level={1} className="w-8" />
                  ))}
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-apricot-700/40" aria-hidden="true" />
                <p className="mt-2 text-xs text-ink-secondary">{t(full === 1 ? '1 jar filled' : `${full} jars filled`, `${full} toples terisi`)}</p>
              </>
            ) : (
              <p className="mt-1 text-xs text-ink-muted">{t('Full jars will sit here.', 'Toples yang penuh akan tersimpan di sini.')}</p>
            )}
          </div>
        </div>
        </div>
      </Card>
    </aside>
  )
}

/** The bear illustration for an activity: wandering a garden for grounding, among leaves otherwise. */
function ActivityScene({ kind }: { kind: Kind }) {
  if (kind === 'grounding')
    return (
      <div className="relative mx-auto aspect-[280/170] w-full max-w-[520px]">
        <Garden className="absolute inset-0 h-full w-full" />
        <LumifyBear pose="walking" className="absolute bottom-[6%] left-1/2 w-[44%] -translate-x-[56%]" />
      </div>
    )
  return (
    <div className="relative mx-auto aspect-[220/180] w-full max-w-[460px]">
      <Leaves className="absolute inset-0 h-full w-full" />
      <LumifyBear pose="love" className="absolute bottom-0 left-1/2 w-[41%] -translate-x-1/2" />
    </div>
  )
}

/** A tinted panel that holds the activity's illustration beside the exercise, matching its height. */
function ScenePanel({ kind, tint }: { kind: Kind; tint: string }) {
  const { t } = useLang()
  return (
    <Card padding="none" className={cn('relative hidden flex-col overflow-hidden bg-gradient-to-b lg:flex', tint)}>
      <div className="p-7 pb-0">
        <p className="font-serif text-2xl leading-snug text-brown-dark">
          {kind === 'grounding'
            ? t('Notice what is around you.', 'Perhatikan apa yang ada di sekitarmu.')
            : t('Take your time.', 'Pelan-pelan saja.')}
        </p>
        <p className="mt-1.5 text-sm text-ink-secondary">
          {kind === 'grounding'
            ? t('Slowly, one sense at a time. You are here, right now.', 'Perlahan, satu indra demi satu. Kamu ada di sini, saat ini.')
            : t('There is no wrong way to do this.', 'Tidak ada cara yang salah untuk melakukannya.')}
        </p>
      </div>
      <div className="mt-auto px-6 pt-6" aria-hidden="true">
        <ActivityScene kind={kind} />
      </div>
    </Card>
  )
}

function Finished({ coach, base, total, onAgain }: { coach: boolean; base: string; total: number; onAgain: () => void }) {
  const { t } = useLang()
  const { spoons } = honeyFrom(total)
  const filledJar = total > 0 && spoons === 0
  const target = filledJar ? 1 : spoons / SPOONS_PER_JAR
  // Start one spoonful lower, then let the honey rise to its new level.
  const [level, setLevel] = useState(() => (filledJar ? (SPOONS_PER_JAR - 1) / SPOONS_PER_JAR : Math.max(0, spoons - 1) / SPOONS_PER_JAR))
  useEffect(() => {
    const timer = window.setTimeout(() => setLevel(target), 350)
    return () => window.clearTimeout(timer)
  }, [target])
  return (
    <Card padding="lg" className="mx-auto flex max-w-xl animate-scale-in flex-col items-center py-10 text-center">
      {coach ? (
        <LumifyBear pose="happy" className="w-24" />
      ) : (
        <div className="flex items-end gap-3">
          <LumifyBear pose={filledJar ? 'excited' : 'love'} scale={0.45} />
          <HoneyJar level={level} className="mb-1 w-20" />
        </div>
      )}
      <h2 className="mt-5 font-serif text-3xl text-brown-dark">{t('Nicely done', 'Bagus sekali')}</h2>
      {!coach ? (
        <p className="mt-2 inline-flex items-center rounded-full bg-amber-soft px-3 py-1 text-xs font-semibold text-brown-dark">
          {filledJar
            ? t('You filled a whole jar of honey!', 'Kamu mengisi satu toples madu penuh!')
            : t(`+1 spoonful of honey · ${spoons} of ${SPOONS_PER_JAR}`, `+1 sendok madu · ${spoons} dari ${SPOONS_PER_JAR}`)}
        </p>
      ) : null}
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-secondary">
        {coach
          ? t('You have the steps fresh in mind. Go gently, and come back any time.', 'Langkah-langkahnya masih segar di ingatan. Pelan-pelan saja, dan kembali kapan pun.')
          : t('Notice how you feel now. Even a small pause counts.', 'Perhatikan perasaanmu sekarang. Jeda sekecil apa pun tetap berarti.')}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        <Button variant="secondary" onClick={onAgain}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t('Do it again', 'Ulangi')}
        </Button>
        <ButtonLink to={base} variant="secondary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {coach ? t('Other guides', 'Panduan lain') : t('Other activities', 'Aktivitas lain')}
        </ButtonLink>
        {!coach ? (
          <ButtonLink to="/app/user/journal">
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
            {t('Write about it', 'Tulis di jurnal')}
          </ButtonLink>
        ) : null}
      </div>
    </Card>
  )
}

/* ------------------------------ Step player ------------------------------ */

type Breath = 'in' | 'hold' | 'out'

function breathOf(text: string): Breath | null {
  const s = text.toLowerCase()
  if (/breathe in|inhale|tarik napas/.test(s)) return 'in'
  if (/breathe out|exhale|hembus|buang napas/.test(s)) return 'out'
  if (/^hold|tahan/.test(s)) return 'hold'
  return null
}

/** Size of the breathing orb for one moment of a step (0.6 = empty lungs, 1 = full). */
function orbAt(steps: ContentStep[], index: number, elapsed: number, running: boolean) {
  const step = steps[index]
  const own = breathOf(step.text)
  const pattern = steps
    .slice(0, index)
    .map((s) => ({ breath: breathOf(s.text), seconds: s.duration_seconds }))
    .filter((p): p is { breath: Breath; seconds: number } => !!p.breath && p.seconds > 0)
  const sizeAfter = (list: { breath: Breath }[], upTo: number) => {
    let size = 0.6
    for (let i = 0; i <= upTo; i++) {
      if (list[i].breath === 'in') size = 1
      if (list[i].breath === 'out') size = 0.6
    }
    return size
  }
  if (!running) return { scale: 0.7, seconds: 0.6, cue: own }
  if (own) {
    return { scale: own === 'hold' ? sizeAfter(pattern, pattern.length - 1) : own === 'in' ? 1 : 0.6, seconds: step.duration_seconds, cue: own }
  }
  // A "repeat" step loops the pattern the earlier steps taught.
  const cycle = pattern.reduce((sum, p) => sum + p.seconds, 0)
  if (!cycle) return { scale: 0.8, seconds: 1, cue: null }
  let position = elapsed % cycle
  for (let i = 0; i < pattern.length; i++) {
    if (position < pattern[i].seconds) {
      return { scale: sizeAfter(pattern, i), seconds: pattern[i].seconds, cue: pattern[i].breath }
    }
    position -= pattern[i].seconds
  }
  return { scale: 0.6, seconds: 1, cue: null }
}

const cueText: Record<Breath, Text> = {
  in: { en: 'Breathe in', id: 'Tarik napas' },
  hold: { en: 'Hold', id: 'Tahan' },
  out: { en: 'Breathe out', id: 'Hembuskan' },
}

function StepPlayer({ activity, onComplete }: { activity: Activity; onComplete: () => void }) {
  const { t } = useLang()
  const steps = activity.steps
  const breathing = activity.kind === 'breathing'
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState<boolean[]>(() => steps.map(() => false))
  const [remaining, setRemaining] = useState(steps[0]?.duration_seconds ?? 0)
  const [running, setRunning] = useState(false)
  const [started, setStarted] = useState(false)
  // Short breathing counts flow on their own; everything else waits for a tap.
  const [autoNext, setAutoNext] = useState(breathing)

  const step = steps[index]
  const length = step?.duration_seconds ?? 0
  const timed = length > 0
  const timeUp = timed && remaining <= 0
  const doneCount = done.filter(Boolean).length

  const goTo = useCallback(
    (next: number, keepRunning: boolean) => {
      setIndex(next)
      setRemaining(steps[next].duration_seconds)
      setRunning(keepRunning && steps[next].duration_seconds > 0)
    },
    [steps],
  )

  const markDone = useCallback(() => {
    const nextDone = done.map((d, i) => (i === index ? true : d))
    setDone(nextDone)
    const nextOpen = nextDone.findIndex((d, i) => !d && i > index)
    const anyOpen = nextDone.findIndex((d) => !d)
    if (anyOpen === -1) {
      setRunning(false)
      onComplete()
      return
    }
    goTo(nextOpen === -1 ? anyOpen : nextOpen, started)
  }, [done, index, onComplete, goTo, started])

  // One-second clock for the current step.
  useEffect(() => {
    if (!running || remaining <= 0) return
    const timer = window.setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [running, remaining])

  // When time runs out: move on by itself only if the person asked for that.
  useEffect(() => {
    if (!running || remaining > 0 || !timed || !autoNext) return
    const timer = window.setTimeout(markDone, 700)
    return () => window.clearTimeout(timer)
  }, [running, remaining, timed, autoNext, markDone])

  // Keyboard: Space starts or pauses, Enter confirms the step.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, button, a, [role="switch"]')) return
      if (event.key === ' ') {
        event.preventDefault()
        if (timed && !timeUp) {
          setStarted(true)
          setRunning((r) => !r)
        }
      } else if (event.key === 'Enter') {
        event.preventDefault()
        markDone()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [timed, timeUp, markDone])

  if (!step) return null

  const progress = timed ? 1 - remaining / length : 0
  const radius = 92
  const circumference = 2 * Math.PI * radius
  const orb = breathing ? orbAt(steps, index, length - remaining, running) : null

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-stretch">
      <Card padding="lg" className="flex flex-col items-center text-center">
        <div className="flex w-full items-center justify-between text-xs font-semibold text-ink-muted">
          <span className="tabular">{t(`Step ${index + 1} of ${steps.length}`, `Langkah ${index + 1} dari ${steps.length}`)}</span>
          <span className="tabular">{t(`${doneCount} done`, `${doneCount} selesai`)}</span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            className="h-full rounded-full bg-gradient-to-r from-apricot-300 to-apricot transition-all duration-500 ease-lumify"
            style={{ width: `${(doneCount / steps.length) * 100}%` }}
          />
        </div>

        <div className="flex w-full flex-1 flex-col items-center justify-center">
        <p key={index} className="mt-6 min-h-[3.5rem] max-w-lg animate-fade-up text-xl font-semibold leading-snug text-brown-dark sm:text-2xl" aria-live="polite">
          {step.text}
        </p>

        {/* Timer ring, with a breathing orb inside for breathing exercises */}
        <div className="relative my-6 flex h-52 w-52 items-center justify-center">
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="100" cy="100" r={radius} fill="none" strokeWidth="6" className="stroke-muted" />
            {timed ? (
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                strokeWidth="6"
                strokeLinecap="round"
                className={cn('transition-[stroke-dashoffset] duration-1000 ease-linear', timeUp ? 'stroke-sage' : 'stroke-apricot')}
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
              />
            ) : null}
          </svg>
          {orb ? (
            <span
              aria-hidden="true"
              className="absolute inset-6 rounded-full bg-gradient-to-br from-sage-soft via-custard-soft to-apricot-200 shadow-[inset_0_-8px_24px_rgba(212,149,77,0.18)] transition-transform ease-in-out"
              style={{ transform: `scale(${orb.scale})`, transitionDuration: `${orb.seconds}s` }}
            />
          ) : (
            <span aria-hidden="true" className={cn('absolute inset-6 rounded-full bg-gradient-to-br from-cream to-apricot-50', running && 'animate-breathe')} />
          )}
          <span className="relative flex flex-col items-center">
            {orb?.cue && running ? <span className="text-sm font-semibold text-brown">{t(cueText[orb.cue])}</span> : null}
            {timed ? (
              <span className={cn('font-serif text-5xl tabular text-brown-dark', timeUp && 'text-sage-deep')}>
                {timeUp ? <Check className="h-12 w-12" aria-label={t('Time is up', 'Waktu habis')} /> : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`}
              </span>
            ) : (
              <span className="text-sm font-medium text-ink-secondary">{t('At your own pace', 'Sesuai ritmemu')}</span>
            )}
          </span>
        </div>

        <p className="min-h-5 text-sm text-ink-secondary" role="status">
          {timeUp
            ? autoNext
              ? t('Moving on…', 'Lanjut…')
              : t('Time is up. Tap “Done” when you are ready.', 'Waktu habis. Ketuk “Selesai” jika kamu sudah siap.')
            : !started && timed
              ? t('Start the timer, or go at your own pace.', 'Mulai timer, atau jalani sesuai ritmemu.')
              : ''}
        </p>

        <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2.5">
          <Button
            variant="ghost"
            size="md"
            disabled={index === 0}
            onClick={() => goTo(index - 1, false)}
            aria-label={t('Previous step', 'Langkah sebelumnya')}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('Back', 'Kembali')}</span>
          </Button>
          {timed && !timeUp ? (
            <Button
              variant="secondary"
              onClick={() => {
                setStarted(true)
                setRunning((r) => !r)
              }}
            >
              {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {running ? t('Pause', 'Jeda') : remaining < length ? t('Resume', 'Lanjutkan') : t('Start timer', 'Mulai timer')}
            </Button>
          ) : null}
          <Button onClick={markDone} className="order-first w-full sm:order-none sm:w-auto sm:min-w-[150px]">
            {index === steps.length - 1 || done.filter((d, i) => !d && i !== index).length === 0 ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('Done, finish', 'Selesai, akhiri')}
              </>
            ) : (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('Done, next step', 'Selesai, lanjut')}
              </>
            )}
          </Button>
        </div>
        <p className="mt-4 hidden text-[11px] text-ink-muted sm:block">
          {t('Space to start or pause · Enter to mark a step done', 'Spasi untuk mulai/jeda · Enter untuk menandai langkah selesai')}
        </p>
        </div>
      </Card>

      <Card padding="md" className="flex flex-col">
        <h2 className="text-sm font-semibold text-brown-dark">{t('Steps', 'Langkah')}</h2>
        <ol className="mt-3 space-y-1.5">
          {steps.map((s, i) => {
            const state = done[i] ? 'done' : i === index ? 'current' : 'next'
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => goTo(i, false)}
                  aria-current={i === index ? 'step' : undefined}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all duration-200 ease-lumify',
                    state === 'current' && 'border-apricot-300 bg-apricot-50 shadow-soft',
                    state === 'done' && 'border-transparent bg-sage-soft/60 hover:bg-sage-soft',
                    state === 'next' && 'border-transparent hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                      state === 'done' ? 'bg-sage text-white' : state === 'current' ? 'bg-apricot text-white' : 'bg-muted-deep text-ink-secondary',
                    )}
                  >
                    {state === 'done' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className={cn('block text-sm leading-snug', state === 'done' ? 'text-ink-secondary' : 'text-brown-dark')}>{s.text}</span>
                    {s.duration_seconds > 0 ? (
                      <span className="mt-0.5 block text-[11px] text-ink-muted">
                        {s.duration_seconds} {t('seconds', 'detik')}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="mt-auto hidden pt-6 lg:block" aria-hidden="true">
          <ActivityScene kind={activity.kind} />
        </div>
        <div className="mt-4 border-t border-line pt-4">
          <Toggle
            checked={autoNext}
            onChange={setAutoNext}
            label={t('Continue automatically', 'Lanjut otomatis')}
            description={t('Go to the next step when its timer ends.', 'Pindah ke langkah berikutnya saat timernya habis.')}
          />
        </div>
      </Card>
    </div>
  )
}

/** The hub at `/toolkit`, one page per activity at `/toolkit/:activityId`. Also serves the guardian coach. */
export default function ToolkitRoute({ coach = false }: { coach?: boolean }) {
  const { activityId } = useParams()
  return activityId ? <ActivityPage key={activityId} coach={coach} /> : <ToolkitHub coach={coach} />
}
