import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, History, NotebookPen, PenLine, Sparkles, Trash2 } from 'lucide-react'
import { api } from '../../api/client'
import { trendRange } from '../../api/dates'
import type { Journal, MoodEntry, Trends, WellbeingCheck } from '../../api/schema'
import { MoodGarden } from '../../components/dashboard/MoodGarden'
import { PageHeader, PrivacyNote } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Drawer, Modal } from '../../components/ui/Modal'
import { Tabs } from '../../components/ui/Controls'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { PhoneBear } from '../../components/ui/PhoneBear'
import { useLang } from '../../i18n'
import { cn } from '../../lib/cn'
import { isMoodLevel, moodByValue, moodScale } from '../../lib/mood'
import { RemoteState, Feedback } from '../connected/shared'
import { useAction, useRemote, words } from '../connected/state'
import { CheckIn } from '../connected/CheckIn'
import { TrendChart } from '../connected/TrendChart'
import { EntryReader, JournalEditor, MoodChip, dayKey, parse } from './Journal'
import { CheckForm, ScoreHistory, bandLabel, bandTone, checks } from './WellbeingCheck'

type Kind = WellbeingCheck['kind']
type HistoryTab = 'checkins' | 'wellbeing' | 'journal'

const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const moodColor = (label: string) => (isMoodLevel(label) ? moodByValue[label].color : '#D9CFC4')

function groupByDay<T>(items: T[] | undefined, at: (item: T) => string) {
  const map = new Map<string, T[]>()
  for (const item of items ?? []) {
    const key = dayKey(at(item))
    map.set(key, [...(map.get(key) ?? []), item])
  }
  return map
}

function dateFromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m, d)
}

export default function JournalCheckInsPage() {
  const { t, locale } = useLang()
  const [params, setParams] = useSearchParams()
  const moods = useRemote<MoodEntry[]>('/v1/mood-entries', true)
  const journals = useRemote<Journal[]>('/v1/journals', true)
  const wellbeing = useRemote<WellbeingCheck[]>('/v1/wellbeing-checks', true)
  const trend = useRemote<Trends>(`/v1/mood-trends?${trendRange()}`)

  const paramCheck = params.get('check')
  const [checkKind, setCheckKind] = useState<Kind | null>(paramCheck === 'who5' || paramCheck === 'digital_balance' ? paramCheck : null)
  const [historyTab, setHistoryTab] = useState<HistoryTab | null>(null)
  const [composing, setComposing] = useState(params.get('write') === '1')
  const [readingId, setReadingId] = useState<string | null>(null)
  // Links such as ?check=who5 or ?write=1 also work while this page is already open
  // (from the command palette, insights, or notifications).
  const paramWrite = params.get('write') === '1'
  const [seenParams, setSeenParams] = useState(`${paramCheck}|${paramWrite}`)
  if (seenParams !== `${paramCheck}|${paramWrite}`) {
    setSeenParams(`${paramCheck}|${paramWrite}`)
    if (paramCheck === 'who5' || paramCheck === 'digital_balance') setCheckKind(paramCheck)
    if (paramWrite) setComposing(true)
  }
  const [editing, setEditing] = useState(false)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [dayOpen, setDayOpen] = useState(false)

  const moodsByDay = useMemo(() => groupByDay(moods.value, (m) => m.occurred_at), [moods.value])
  const journalsByDay = useMemo(() => groupByDay(journals.value, (j) => j.created_at), [journals.value])
  const checksByDay = useMemo(() => groupByDay(wellbeing.value, (c) => c.created_at), [wellbeing.value])

  const latestJournal = journals.value?.[0]
  const journalDay = selectedDay ?? (latestJournal ? dayKey(latestJournal.created_at) : keyOf(new Date()))
  const dayJournals = journalsByDay.get(journalDay) ?? []
  const reading = journals.value?.find((j) => j.id === readingId) ?? null

  const clearParam = (name: string) => {
    if (!params.has(name)) return
    const next = new URLSearchParams(params)
    next.delete(name)
    setParams(next, { replace: true })
  }

  const openEntry = (id: string) => {
    setDayOpen(false)
    setHistoryTab(null)
    setEditing(false)
    setReadingId(id)
  }

  const latest = (kind: Kind) => wellbeing.value?.find((c) => c.kind === kind)

  return (
    <>
      <PageHeader
        title={t('Journal & Check-ins', 'Jurnal & Check-in')}
        description={t(
          'Check in, reflect, and see how your days add up. Only you can read this.',
          'Check-in, refleksi, dan lihat perjalanan harimu. Hanya kamu yang bisa membacanya.',
        )}
        action={
          <Button size="lg" onClick={() => setComposing(true)}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            {t('Write an entry', 'Tulis jurnal')}
          </Button>
        }
      />

      {/* Two rows so each pair of cards shares one height: check-up beside the graph, journal beside the calendar. */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <div>
            <CheckIn
              compact
              entries={moods.value}
              onSaved={() => {
                moods.reload()
                trend.reload()
              }}
            />
            <RemoteState remote={moods} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-start sm:gap-5">
            <CheckBubble
              label={t('Wellbeing check', 'Cek kesejahteraan')}
              hint={latest('who5') ? `${t('Last', 'Terakhir')}: ${latest('who5')!.score}/100` : t('Not taken yet', 'Belum diisi')}
              onClick={() => setCheckKind('who5')}
            >
              <LumifyBear pose="love" className="w-[58px]" />
            </CheckBubble>
            <CheckBubble
              label={t('Digital balance', 'Keseimbangan digital')}
              hint={
                latest('digital_balance')
                  ? `${t('Last', 'Terakhir')}: ${latest('digital_balance')!.score}/100`
                  : t('Not taken yet', 'Belum diisi')
              }
              onClick={() => setCheckKind('digital_balance')}
            >
              <PhoneBear className="w-[56px]" />
            </CheckBubble>
            <div className="flex basis-full justify-center sm:ml-auto sm:basis-auto">
              <button
                type="button"
                onClick={() => setHistoryTab('checkins')}
                className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300"
              >
                <History className="h-4 w-4 text-apricot-700" aria-hidden="true" />
                {t('View history', 'Lihat riwayat')}
              </button>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <Card padding="lg" className="h-full space-y-4">
            <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Mood overview', 'Ringkasan mood')}</h2>
            <RemoteState remote={trend} />
            {trend.value && <TrendChart value={trend.value} variant="level" />}
            <PrivacyNote>{t('The average of the labels you chose each day, not a clinical score.', 'Rata-rata label yang kamu pilih tiap hari, bukan skor klinis.')}</PrivacyNote>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col">
          <RemoteState remote={journals} />
          <JournalDayCard
            key={journalDay}
            dayLabel={dateFromKey(journalDay).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
            entries={dayJournals}
            isToday={journalDay === keyOf(new Date())}
            loading={!journals.value}
            onOpen={openEntry}
            onWrite={() => setComposing(true)}
          />
        </div>

        <div className="min-w-0">
          <MoodCalendar
            moodsByDay={moodsByDay}
            journalsByDay={journalsByDay}
            checksByDay={checksByDay}
            selected={selectedDay}
            onSelect={(key) => {
              setSelectedDay(key)
              setDayOpen(true)
            }}
          />
        </div>
      </div>

      {moods.value ? (
        <div className="mt-5">
          <MoodGarden entries={moods.value} />
        </div>
      ) : null}

      {/* Day details, on the right */}
      <Drawer
        open={dayOpen}
        onClose={() => setDayOpen(false)}
        title={selectedDay ? dateFromKey(selectedDay).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''}
        width="max-w-md"
      >
        {selectedDay ? (
          <DayDetails
            moods={moodsByDay.get(selectedDay) ?? []}
            journals={journalsByDay.get(selectedDay) ?? []}
            checks={checksByDay.get(selectedDay) ?? []}
            onOpenEntry={openEntry}
          />
        ) : null}
      </Drawer>

      {/* Wellbeing / digital balance form */}
      <Modal
        open={!!checkKind}
        onClose={() => {
          setCheckKind(null)
          clearParam('check')
        }}
        title={checkKind ? t(checks[checkKind].title) : ''}
        description={checkKind ? t(checks[checkKind].intro) : undefined}
        size="lg"
      >
        {checkKind ? <CheckForm key={checkKind} embedded def={checks[checkKind]} onSaved={wellbeing.reload} /> : null}
      </Modal>

      {/* History */}
      <Modal open={!!historyTab} onClose={() => setHistoryTab(null)} title={t('Your history', 'Riwayatmu')} size="lg">
        {historyTab ? (
          <div className="space-y-5">
            <Tabs<HistoryTab>
              value={historyTab}
              onChange={setHistoryTab}
              tabs={[
                { value: 'checkins', label: t('Mood check-ins', 'Check-in mood'), count: moods.value?.length },
                { value: 'wellbeing', label: t('Wellbeing', 'Kesejahteraan'), count: wellbeing.value?.length },
                { value: 'journal', label: t('Journal', 'Jurnal'), count: journals.value?.length },
              ]}
            />
            {historyTab === 'checkins' && (
              <MoodHistory
                entries={moods.value ?? []}
                onChanged={() => {
                  moods.reload()
                  trend.reload()
                }}
              />
            )}
            {historyTab === 'wellbeing' && (
              <div className="grid gap-5 md:grid-cols-2">
                <ScoreHistory def={checks.who5} remote={wellbeing} />
                <ScoreHistory def={checks.digital_balance} remote={wellbeing} />
              </div>
            )}
            {historyTab === 'journal' && <JournalList entries={journals.value ?? []} onOpen={openEntry} />}
          </div>
        ) : null}
      </Modal>

      {/* New journal entry */}
      <Modal
        open={composing}
        onClose={() => {
          setComposing(false)
          clearParam('write')
        }}
        title={t('New journal entry', 'Jurnal baru')}
        description={new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        size="lg"
      >
        {composing ? (
          <JournalEditor
            onDone={() => {
              setComposing(false)
              clearParam('write')
              setSelectedDay(null)
              journals.reload()
              moods.reload()
              trend.reload()
            }}
          />
        ) : null}
      </Modal>

      {/* Read / edit an entry */}
      <Modal
        open={!!reading}
        onClose={() => setReadingId(null)}
        title={editing ? t('Edit entry', 'Ubah jurnal') : t('Journal entry', 'Jurnal')}
        description={reading ? new Date(reading.created_at).toLocaleString(locale, { dateStyle: 'full', timeStyle: 'short' }) : undefined}
        size="lg"
      >
        {reading ? (
          editing ? (
            <JournalEditor
              key={`${reading.id}:${reading.version}`}
              entry={reading}
              onDone={() => {
                setEditing(false)
                journals.reload()
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <EntryReader
              entry={reading}
              onEdit={() => setEditing(true)}
              onDeleted={() => {
                setReadingId(null)
                journals.reload()
              }}
            />
          )
        ) : null}
      </Modal>
    </>
  )
}

function CheckBubble({ label, hint, onClick, children }: { label: string; hint: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="group flex w-[136px] flex-col items-center gap-2 text-center focus-visible:outline-none">
      <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full border border-custard/50 bg-gradient-to-br from-cream to-apricot-50 shadow-card transition-all duration-300 ease-lumify group-hover:-translate-y-0.5 group-hover:border-apricot-300 group-hover:shadow-soft group-focus-visible:ring-2 group-focus-visible:ring-apricot">
        {children}
      </span>
      <span className="whitespace-nowrap text-[13px] font-semibold leading-tight text-brown-dark">{label}</span>
      <span className="-mt-1 text-[11px] text-ink-muted">{hint}</span>
    </button>
  )
}

function JournalDayCard({
  dayLabel,
  entries,
  isToday,
  loading,
  onOpen,
  onWrite,
}: {
  dayLabel: string
  entries: Journal[]
  isToday: boolean
  loading: boolean
  onOpen: (id: string) => void
  onWrite: () => void
}) {
  const { t, locale } = useLang()
  const [activeId, setActiveId] = useState<string>(entries[0]?.id ?? '')
  const entry = entries.find((e) => e.id === activeId) ?? entries[0]
  const mood = entry ? parse(entry).mood : null

  return (
    <Card padding="lg" className="group/day relative flex min-h-[260px] flex-1 flex-col overflow-hidden">
      {entry ? (
        // A soft wash in the colour of that day's mood, instead of a hard stripe.
        <span
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-[0.16] blur-3xl"
          style={{ background: mood ? moodByValue[mood].color : 'rgb(var(--c-apricot-300))' }}
          aria-hidden="true"
        />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {dayLabel}
        </p>
        {entry?.session_id ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-apricot-50 px-2 py-0.5 text-xs font-medium text-apricot-800">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {t('From a chat', 'Dari obrolan')}
          </span>
        ) : null}
      </div>

      {entries.length > 1 ? (
        <Tabs<string>
          size="sm"
          className="mt-3"
          value={entry?.id ?? ''}
          onChange={setActiveId}
          tabs={entries.map((e) => ({
            value: e.id,
            label: new Date(e.created_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
          }))}
        />
      ) : null}

      {entry ? (
        <>
          <h2 className="mt-3 font-serif text-[24px] leading-snug text-brown-dark">{entry.topic}</h2>
          <p className="mt-2 line-clamp-[12] whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{entry.reflection}</p>
          {mood ? (
            <div className="mt-4">
              <MoodChip mood={mood} />
            </div>
          ) : null}
          <div className="relative mt-auto flex items-end justify-between gap-3 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => onOpen(entry.id)}>
                {t('View more', 'Lihat selengkapnya')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              {isToday ? null : (
                <Button variant="ghost" size="sm" onClick={onWrite}>
                  <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Write today', 'Tulis hari ini')}
                </Button>
              )}
            </div>
            <LumifyBear pose="reading" className="-mb-2 -mr-2 hidden w-20 shrink-0 opacity-90 transition-transform duration-500 ease-lumify group-hover/day:-rotate-3 group-hover/day:scale-105 sm:block" />
          </div>
        </>
      ) : loading ? null : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
          <LumifyBear pose="reading" className="w-20" />
          <p className="max-w-xs text-sm text-ink-secondary">
            {isToday
              ? t('No journal entry yet today. A few honest sentences are enough.', 'Belum ada jurnal hari ini. Beberapa kalimat jujur sudah cukup.')
              : t('No journal entry on this day.', 'Tidak ada jurnal di hari ini.')}
          </p>
          {isToday ? (
            <Button size="sm" onClick={onWrite}>
              <PenLine className="h-4 w-4" aria-hidden="true" />
              {t('Write an entry', 'Tulis jurnal')}
            </Button>
          ) : null}
        </div>
      )}
    </Card>
  )
}

function MoodCalendar({
  moodsByDay,
  journalsByDay,
  checksByDay,
  selected,
  onSelect,
}: {
  moodsByDay: Map<string, MoodEntry[]>
  journalsByDay: Map<string, Journal[]>
  checksByDay: Map<string, WellbeingCheck[]>
  selected: string | null
  onSelect: (key: string) => void
}) {
  const { t, locale } = useLang()
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [today] = useState(() => new Date())
  const todayKey = keyOf(today)
  const isCurrentMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()

  // Weeks start on Monday.
  const lead = (month.getDay() + 6) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ]
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: 'narrow' }))

  return (
    <Card padding="lg">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">
          {month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
        </h2>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            className="rounded-xl p-2 text-ink-muted transition hover:bg-muted hover:text-brown-dark"
            aria-label={t('Previous month', 'Bulan sebelumnya')}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={isCurrentMonth}
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            className="rounded-xl p-2 text-ink-muted transition hover:bg-muted hover:text-brown-dark disabled:opacity-30 disabled:hover:bg-transparent"
            aria-label={t('Next month', 'Bulan berikutnya')}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-ink-muted" aria-hidden="true">
        {weekdays.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => {
          if (!day) return <span key={`blank-${i}`} />
          const key = keyOf(day)
          const dayMoods = moodsByDay.get(key) ?? []
          const hasJournal = journalsByDay.has(key)
          const hasCheck = checksByDay.has(key)
          const mood = dayMoods[0]?.label
          const future = day.getTime() > today.getTime()
          return (
            <button
              key={key}
              type="button"
              disabled={future}
              onClick={() => onSelect(key)}
              aria-pressed={selected === key}
              aria-label={`${day.toLocaleDateString(locale, { day: 'numeric', month: 'long' })}${mood ? `, ${words(mood)}` : ''}${hasJournal ? `, ${t('journal', 'jurnal')}` : ''}`}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-center gap-1 rounded-xl text-[13px] font-medium leading-none tabular transition sm:gap-1.5 sm:text-sm',
                future ? 'text-ink-faint' : 'text-brown-dark hover:-translate-y-px hover:shadow-card',
                !mood && !future && 'bg-muted/60',
                key === todayKey && 'ring-2 ring-brown/40',
                selected === key && 'ring-2 ring-apricot',
              )}
              style={mood ? { background: `${moodColor(mood)}38` } : undefined}
            >
              <span>{day.getDate()}</span>
              {/* Always reserve the dot row so every number sits at the same height. */}
              <span className="flex h-1 gap-0.5 sm:h-1.5">
                {mood ? <span className="h-1 w-1 rounded-full sm:h-1.5 sm:w-1.5" style={{ background: moodColor(mood) }} /> : null}
                {hasJournal ? <span className="h-1 w-1 rounded-full bg-brown sm:h-1.5 sm:w-1.5" /> : null}
                {hasCheck ? <span className="h-1 w-1 rounded-full border-[0.5px] border-brown bg-surface sm:h-1.5 sm:w-1.5 sm:border" /> : null}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[11px] text-ink-secondary">
        {moodScale.map((m) => (
          <span key={m.value} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: m.color }} aria-hidden="true" />
            {t(m.short)}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brown" aria-hidden="true" />
          {t('Journal', 'Jurnal')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full border border-brown bg-surface" aria-hidden="true" />
          {t('Check', 'Cek')}
        </span>
      </div>
    </Card>
  )
}

function DayDetails({
  moods,
  journals,
  checks: dayChecks,
  onOpenEntry,
}: {
  moods: MoodEntry[]
  journals: Journal[]
  checks: WellbeingCheck[]
  onOpenEntry: (id: string) => void
}) {
  const { t, locale } = useLang()
  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })

  if (!moods.length && !journals.length && !dayChecks.length)
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <LumifyBear pose="sleeping" className="w-28" />
        <p className="text-sm text-ink-secondary">{t('Nothing was recorded on this day.', 'Tidak ada catatan di hari ini.')}</p>
      </div>
    )

  return (
    <div className="space-y-6 px-5 py-5">
      {moods.length ? (
        <section>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Mood', 'Mood')}</h3>
          <ul className="space-y-2">
            {moods.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: moodColor(m.label) }} aria-hidden="true" />
                <span className="flex-1 text-sm font-medium text-brown-dark">{words(m.label)}</span>
                <span className="text-xs text-ink-muted">
                  {time(m.occurred_at)} · {m.source === 'check_in' ? t('Check-in', 'Check-in') : t('Conversation', 'Percakapan')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {journals.length ? (
        <section>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Journal', 'Jurnal')}</h3>
          <ul className="space-y-2">
            {journals.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => onOpenEntry(j.id)}
                  className="block w-full rounded-2xl border border-line bg-surface px-4 py-3 text-left transition hover:border-apricot-300 hover:shadow-card"
                >
                  <span className="text-xs text-ink-muted">{time(j.created_at)}</span>
                  <span className="mt-0.5 block font-serif text-lg leading-snug text-brown-dark">{j.topic}</span>
                  <span className="mt-1 line-clamp-2 block text-sm text-ink-secondary">{j.reflection}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {dayChecks.length ? (
        <section>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Checks', 'Cek')}</h3>
          <ul className="space-y-2">
            {dayChecks.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
                <span className="flex-1 text-sm font-medium text-brown-dark">{t(checks[c.kind].title)}</span>
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', bandTone[c.band].chip)}>
                  {c.score}/100 · {t(bandLabel(c.kind, c.band))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

const HISTORY_PREVIEW = 10

function MoodHistory({ entries, onChanged }: { entries: MoodEntry[]; onChanged: () => void }) {
  const { t, locale } = useLang()
  const action = useAction()
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? entries : entries.slice(0, HISTORY_PREVIEW)
  if (!entries.length) return <p className="py-6 text-center text-sm text-ink-secondary">{t('No check-ins yet.', 'Belum ada check-in.')}</p>
  return (
    <div>
      <ul>
        {shown.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: moodColor(m.label) }} aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium text-brown-dark">{words(m.label)}</p>
                <p className="text-sm text-ink-secondary">
                  {new Date(m.occurred_at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
                  {m.source === 'check_in' ? t('Check-in', 'Check-in') : t('Conversation', 'Percakapan')}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={action.busy}
              aria-label={t('Delete this check-in', 'Hapus check-in ini')}
              onClick={() => {
                if (window.confirm(t('Delete this check-in?', 'Hapus check-in ini?')))
                  void action.run(async () => {
                    await api(`/v1/mood-entries/${m.id}`, { method: 'DELETE' })
                    onChanged()
                  }, t('Deleted.', 'Terhapus.'))
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      {entries.length > HISTORY_PREVIEW ? (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mx-auto mt-3 flex rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-brown-dark shadow-card transition hover:border-apricot-300"
        >
          {showAll ? t('Show less', 'Tampilkan lebih sedikit') : t(`See more (${entries.length - HISTORY_PREVIEW})`, `Lihat lainnya (${entries.length - HISTORY_PREVIEW})`)}
        </button>
      ) : null}
      <Feedback {...action} />
    </div>
  )
}

function JournalList({ entries, onOpen }: { entries: Journal[]; onOpen: (id: string) => void }) {
  const { t, locale } = useLang()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = entries.filter((e) => !q || `${e.topic} ${e.reflection} ${e.insights.join(' ')}`.toLowerCase().includes(q))
  if (!entries.length)
    return (
      <p className="flex flex-col items-center gap-2 py-6 text-center text-sm text-ink-secondary">
        <NotebookPen className="h-5 w-5 text-ink-muted" aria-hidden="true" />
        {t('Your journal entries will appear here.', 'Jurnalmu akan muncul di sini.')}
      </p>
    )
  return (
    <div className="space-y-3">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('Search title, text or #tag', 'Cari judul, isi, atau #tag')}
        aria-label={t('Search entries', 'Cari jurnal')}
        className="h-11 w-full rounded-2xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/20"
      />
      <ul className="space-y-2">
        {shown.map((e) => {
          const mood = parse(e).mood
          return (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => onOpen(e.id)}
                className="flex w-full items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition hover:border-apricot-300 hover:shadow-card"
              >
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: mood ? moodByValue[mood].color : 'rgb(var(--c-line-strong))' }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-ink-muted">
                    {new Date(e.created_at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                  <span className="block font-medium text-brown-dark">{e.topic}</span>
                  <span className="line-clamp-1 block text-sm text-ink-secondary">{e.reflection}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
