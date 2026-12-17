import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  Flame,
  Hash,
  Lightbulb,
  MessageCircleHeart,
  NotebookPen,
  PenLine,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import { api } from '../../api/client'
import type { Journal, MoodEntry } from '../../api/schema'
import { PageHeader, EmptyState } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Tabs } from '../../components/ui/Controls'
import { useToast } from '../../context/ToastContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { isMoodLevel, moodByValue, moodScale } from '../../lib/mood'
import type { MoodLevel } from '../../lib/mood'
import { readStorage, writeStorage, clearStorage } from '../../lib/storage'
import { RemoteState } from '../connected/shared'
import { useRemote } from '../connected/state'
import { formatWait, useCheckInLock } from '../connected/CheckIn'

const DRAFT_KEY = 'lumify.journal.draft'
const MAX_BODY = 3000
const MAX_TITLE = 160

/** Gentle starting points. Each one fits the digital-wellbeing focus. */
const prompts: { title: Text; body: Text }[] = [
  {
    title: { en: 'What took my energy today', id: 'Yang menguras energiku hari ini' },
    body: { en: 'Today my energy went mostly to… and I noticed that…', id: 'Hari ini energiku paling banyak terpakai untuk… dan aku menyadari bahwa…' },
  },
  {
    title: { en: 'One small win', id: 'Satu kemenangan kecil' },
    body: { en: 'Something small that went well today was…', id: 'Hal kecil yang berjalan baik hari ini adalah…' },
  },
  {
    title: { en: 'Worries, sorted', id: 'Memilah kekhawatiran' },
    body: {
      en: 'What I am worried about:\n\nWhat is within my control:\n\nWhat I can let go of for now:',
      id: 'Yang sedang aku khawatirkan:\n\nYang bisa aku kendalikan:\n\nYang bisa aku lepaskan dulu:',
    },
  },
  {
    title: { en: 'My screen time and me', id: 'Aku dan waktu layarku' },
    body: { en: 'Today my phone and laptop made me feel… One thing I want to try tomorrow is…', id: 'Hari ini ponsel dan laptopku membuatku merasa… Satu hal yang ingin kucoba besok adalah…' },
  },
  {
    title: { en: 'A kind note to myself', id: 'Catatan baik untuk diriku' },
    body: { en: 'If my best friend felt the way I feel now, I would tell them…', id: 'Kalau sahabatku merasakan yang kurasakan sekarang, aku akan bilang…' },
  },
  {
    title: { en: 'Three things I am grateful for', id: 'Tiga hal yang kusyukuri' },
    body: { en: '1. \n2. \n3. ', id: '1. \n2. \n3. ' },
  },
]

interface Parsed {
  mood: MoodLevel | null
  tags: string[]
  insights: string[]
}

/** Written entries keep their mood and tags in the insights list as `mood:x` and `#tag`. */
function parse(entry: Pick<Journal, 'insights'>): Parsed {
  let mood: MoodLevel | null = null
  const tags: string[] = []
  const insights: string[] = []
  for (const item of entry.insights) {
    if (item.startsWith('mood:')) {
      const value = item.slice(5)
      if (isMoodLevel(value)) mood = value
    } else if (item.startsWith('#')) tags.push(item.slice(1))
    else if (item.trim()) insights.push(item)
  }
  return { mood, tags, insights }
}

function serialize(mood: MoodLevel | null, tags: string[], keep: string[] = []) {
  const out = [...(mood ? [`mood:${mood}`] : []), ...tags.map((t) => `#${t}`), ...keep]
  return out.slice(0, 5)
}

const wordCount = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)

function dayKey(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function streak(entries: Journal[]) {
  const days = new Set(entries.map((e) => dayKey(e.created_at)))
  const cursor = new Date()
  // Today does not break the streak until it is over.
  if (!days.has(dayKey(cursor.toISOString()))) cursor.setDate(cursor.getDate() - 1)
  let count = 0
  while (days.has(dayKey(cursor.toISOString()))) {
    count++
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

type Filter = 'all' | 'written' | 'conversation'

export default function JournalPage() {
  const remote = useRemote<Journal[]>('/v1/journals', true)
  const { t, locale } = useLang()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [composing, setComposing] = useState(false)
  const [startPrompt, setStartPrompt] = useState<number | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const all = useMemo(() => remote.value ?? [], [remote.value])
  const entries = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all.filter((e) => {
      if (filter === 'written' && e.session_id) return false
      if (filter === 'conversation' && !e.session_id) return false
      return !q || `${e.topic} ${e.reflection} ${e.insights.join(' ')}`.toLowerCase().includes(q)
    })
  }, [all, filter, query])

  const groups = useMemo(() => {
    const map = new Map<string, Journal[]>()
    for (const e of entries) {
      const label = new Date(e.created_at).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
      map.set(label, [...(map.get(label) ?? []), e])
    }
    return [...map.entries()]
  }, [entries, locale])

  const now = new Date()
  const thisMonth = all.filter((e) => {
    const d = new Date(e.created_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
  const words = all.reduce((sum, e) => sum + wordCount(e.reflection), 0)
  const selected = all.find((e) => e.id === openId) ?? null

  const openComposer = (prompt: number | null = null) => {
    setStartPrompt(prompt)
    setComposing(true)
  }

  return (
    <>
      <PageHeader
        title={t('Your journal', 'Jurnalmu')}
        description={t(
          'Write what you feel, in your own words. Naming a feeling is the first step to easing it. Only you can read this.',
          'Tulis apa yang kamu rasakan dengan kata-katamu sendiri. Menamai perasaan adalah langkah pertama untuk meringankannya. Hanya kamu yang bisa membacanya.',
        )}
        action={
          <Button size="lg" onClick={() => openComposer()}>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            {t('Write an entry', 'Tulis jurnal')}
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {/* Quick start */}
          <Card padding="lg" tone="cream" className="mesh-warm relative overflow-hidden">
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">
                  {t('Not sure where to start?', 'Bingung mulai dari mana?')}
                </p>
                <h2 className="mt-1 text-lg font-semibold tracking-headline text-brown-dark">
                  {t('Pick a prompt and just begin.', 'Pilih satu pemantik, lalu mulai saja.')}
                </h2>
              </div>
              <Button variant="dark" onClick={() => openComposer()}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t('Blank page', 'Halaman kosong')}
              </Button>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-2">
              {prompts.map((p, i) => (
                <button
                  key={p.title.en}
                  type="button"
                  onClick={() => openComposer(i)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-custard/60 bg-surface/80 px-3.5 py-2 text-sm font-medium text-brown-dark transition hover:-translate-y-px hover:border-apricot-300 hover:bg-surface hover:shadow-soft"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-apricot-700" aria-hidden="true" />
                  {t(p.title)}
                </button>
              ))}
            </div>
          </Card>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              tabs={[
                { value: 'all', label: t('All', 'Semua'), count: all.length },
                { value: 'written', label: t('Written', 'Ditulis'), count: all.filter((e) => !e.session_id).length },
                { value: 'conversation', label: t('From chats', 'Dari obrolan'), count: all.filter((e) => e.session_id).length },
              ]}
            />
            <label className="relative block 2xl:w-72">
              <span className="sr-only">{t('Search entries', 'Cari jurnal')}</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search title, text or #tag', 'Cari judul, isi, atau #tag')}
                className="h-11 w-full rounded-2xl border border-line bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/20"
              />
            </label>
          </div>

          <RemoteState remote={remote} />
          {remote.value && entries.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              bear="reading"
              title={query || filter !== 'all' ? t('No matching entries', 'Tidak ada jurnal yang cocok') : t('Your story starts here', 'Ceritamu dimulai di sini')}
              description={t(
                'Write your first entry. A few honest sentences are enough.',
                'Tulis jurnal pertamamu. Beberapa kalimat jujur sudah cukup.',
              )}
              action={
                <Button onClick={() => openComposer()}>
                  <PenLine className="h-4 w-4" aria-hidden="true" />
                  {t('Write an entry', 'Tulis jurnal')}
                </Button>
              }
            />
          ) : null}

          {groups.map(([month, list]) => (
            <section key={month} aria-label={month}>
              <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {month}
              </h2>
              <ul className="grid gap-4 md:grid-cols-2">
                {list.map((entry) => (
                  <li key={entry.id}>
                    <EntryCard
                      entry={entry}
                      onOpen={() => {
                        setEditing(false)
                        setOpenId(entry.id)
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Side column */}
        <aside className="space-y-5">
          <Card padding="lg">
            <h2 className="text-[15px] font-semibold text-brown-dark">{t('Your writing', 'Tulisanmu')}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <Stat icon={BookOpen} label={t('entries', 'jurnal')} value={all.length} />
              <Stat icon={CalendarDays} label={t('this month', 'bulan ini')} value={thisMonth} />
              <Stat icon={Flame} label={t('day streak', 'hari beruntun')} value={streak(all)} tone="apricot" />
              <Stat icon={Type} label={t('words', 'kata')} value={words} />
            </dl>
          </Card>
          <MoodStrip entries={all} />
          <Card padding="lg" tone="cream">
            <MessageCircleHeart className="h-5 w-5 text-apricot-700" aria-hidden="true" />
            <h2 className="mt-2 text-[15px] font-semibold text-brown-dark">{t('Prefer to talk?', 'Lebih suka bercerita?')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
              {t(
                'Talk to Lumify and it can turn the conversation into a journal entry for you to keep.',
                'Ngobrol dengan Lumify, dan percakapan itu bisa dijadikan jurnal untuk kamu simpan.',
              )}
            </p>
          </Card>
        </aside>
      </div>

      <Modal
        open={composing}
        onClose={() => setComposing(false)}
        title={t('New journal entry', 'Jurnal baru')}
        description={new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        size="lg"
      >
        {composing ? (
          <JournalEditor
            key={`new-${startPrompt}`}
            prompt={startPrompt}
            onDone={() => {
              setComposing(false)
              remote.reload()
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={!!selected}
        onClose={() => setOpenId(null)}
        title={editing ? t('Edit entry', 'Ubah jurnal') : t('Journal entry', 'Jurnal')}
        description={selected ? new Date(selected.created_at).toLocaleString(locale, { dateStyle: 'full', timeStyle: 'short' }) : undefined}
        size="lg"
      >
        {selected ? (
          editing ? (
            <JournalEditor
              key={`${selected.id}:${selected.version}`}
              entry={selected}
              onDone={() => {
                setEditing(false)
                remote.reload()
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <EntryReader
              entry={selected}
              onEdit={() => setEditing(true)}
              onDeleted={() => {
                setOpenId(null)
                remote.reload()
              }}
            />
          )
        ) : null}
      </Modal>
    </>
  )
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof BookOpen; label: string; value: number; tone?: 'apricot' }) {
  return (
    <div className={cn('rounded-2xl p-3.5', tone === 'apricot' ? 'bg-apricot-50' : 'bg-cream')}>
      <Icon className={cn('h-4 w-4', tone === 'apricot' ? 'text-apricot-700' : 'text-brown-soft')} aria-hidden="true" />
      <dd className="mt-2 text-2xl font-semibold leading-none text-brown-dark tabular">{value.toLocaleString()}</dd>
      <dt className="mt-1 text-xs text-ink-secondary">{label}</dt>
    </div>
  )
}

/** The last fourteen written entries as coloured dots, so patterns jump out. */
function MoodStrip({ entries }: { entries: Journal[] }) {
  const { t, locale } = useLang()
  const days = useMemo(() => {
    const out: { label: string; mood: MoodLevel | null; has: boolean }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = dayKey(d.toISOString())
      const today = entries.filter((e) => dayKey(e.created_at) === key)
      const mood = today.map((e) => parse(e).mood).find(Boolean) ?? null
      out.push({ label: d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }), mood, has: today.length > 0 })
    }
    return out
  }, [entries, locale])
  return (
    <Card padding="lg">
      <h2 className="text-[15px] font-semibold text-brown-dark">{t('Last 14 days', '14 hari terakhir')}</h2>
      <ol className="mt-4 grid grid-cols-7 gap-2" aria-label={t('Journal moods per day', 'Mood jurnal per hari')}>
        {days.map((d) => (
          <li key={d.label} title={`${d.label}${d.mood ? ` · ${t(moodByValue[d.mood].label)}` : ''}`}>
            <span
              className={cn('block aspect-square rounded-xl border', d.has ? 'border-transparent' : 'border-dashed border-line-strong bg-transparent')}
              style={d.has ? { background: d.mood ? moodByValue[d.mood].color : 'rgb(var(--c-brown-200))' } : undefined}
            />
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5">
        {moodScale.map((m) => (
          <span key={m.value} className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
            <span className="h-2 w-2 rounded-full" style={{ background: m.color }} aria-hidden="true" />
            {t(m.short)}
          </span>
        ))}
      </div>
    </Card>
  )
}

function MoodChip({ mood }: { mood: MoodLevel }) {
  const { t } = useLang()
  const m = moodByValue[mood]
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-brown-dark">
      <span className="h-2 w-2 rounded-full" style={{ background: m.color }} aria-hidden="true" />
      {t(m.label)}
    </span>
  )
}

function EntryCard({ entry, onOpen }: { entry: Journal; onOpen: () => void }) {
  const { t, locale } = useLang()
  const { mood, tags } = parse(entry)
  return (
    <button type="button" onClick={onOpen} className="group block h-full w-full text-left">
      <Card interactive padding="none" className="relative flex h-full flex-col overflow-hidden p-5">
        <span
          className="absolute inset-y-0 left-0 w-1"
          style={{ background: mood ? moodByValue[mood].color : 'rgb(var(--c-line-strong))' }}
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>
            {new Date(entry.created_at).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
            {new Date(entry.created_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
          </span>
          {entry.session_id ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-apricot-50 px-2 py-0.5 font-medium text-apricot-800">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t('From a chat', 'Dari obrolan')}
            </span>
          ) : null}
        </div>
        <h3 className="mt-3 font-serif text-[22px] leading-snug text-brown-dark">{entry.topic}</h3>
        <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{entry.reflection}</p>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          {mood ? <MoodChip mood={mood} /> : null}
          {tags.map((tag) => (
            <span key={tag} className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-secondary">
              #{tag}
            </span>
          ))}
          <span className="ml-auto text-xs font-semibold text-brown opacity-0 transition group-hover:opacity-100">
            {t('Read →', 'Baca →')}
          </span>
        </div>
      </Card>
    </button>
  )
}

function EntryReader({ entry, onEdit, onDeleted }: { entry: Journal; onEdit: () => void; onDeleted: () => void }) {
  const { t } = useLang()
  const { toast } = useToast()
  const { mood, tags, insights } = parse(entry)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <article className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {mood ? <MoodChip mood={mood} /> : null}
        {tags.map((tag) => (
          <span key={tag} className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-secondary">
            #{tag}
          </span>
        ))}
        <span className="text-xs text-ink-muted">
          {wordCount(entry.reflection)} {t('words', 'kata')}
        </span>
      </div>
      <h3 className="font-serif text-[30px] leading-tight text-brown-dark">{entry.topic}</h3>
      <p className="whitespace-pre-wrap text-[15px] leading-[1.8] text-ink">{entry.reflection}</p>
      {insights.length ? (
        <div className="rounded-2xl border border-apricot-200 bg-apricot-50 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-apricot-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Insights from your chat', 'Insight dari obrolanmu')}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-brown-dark">
            {insights.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-terracotta-dark">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-terracotta-dark">{t('Delete for good?', 'Hapus permanen?')}</span>
            <Button
              size="sm"
              variant="danger"
              loading={busy}
              onClick={async () => {
                setBusy(true)
                setError('')
                try {
                  await api(`/v1/journals/${entry.id}`, { method: 'DELETE' })
                  toast(t('Entry deleted', 'Jurnal dihapus'))
                  onDeleted()
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Error')
                  setBusy(false)
                }
              }}
            >
              {t('Yes, delete', 'Ya, hapus')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              {t('Keep it', 'Simpan saja')}
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t('Delete', 'Hapus')}
          </Button>
        )}
        <Button onClick={onEdit}>
          <PenLine className="h-4 w-4" aria-hidden="true" />
          {t('Edit entry', 'Ubah jurnal')}
        </Button>
      </div>
    </article>
  )
}

interface Draft {
  title: string
  body: string
  mood: MoodLevel | null
  tags: string[]
}

function JournalEditor({
  entry,
  prompt = null,
  onDone,
  onCancel,
}: {
  entry?: Journal
  prompt?: number | null
  onDone: () => void
  onCancel?: () => void
}) {
  const { t } = useLang()
  const { toast } = useToast()
  const isNew = !entry
  const parsed = entry ? parse(entry) : null
  const [draft, setDraft] = useState<Draft>(() => {
    if (entry) return { title: entry.topic, body: entry.reflection, mood: parsed?.mood ?? null, tags: parsed?.tags ?? [] }
    const saved = readStorage<Draft | null>(DRAFT_KEY, null)
    if (prompt !== null && prompts[prompt]) {
      const p = prompts[prompt]
      return { title: t(p.title), body: t(p.body), mood: saved?.mood ?? null, tags: saved?.tags ?? [] }
    }
    return saved ?? { title: '', body: '', mood: null, tags: [] }
  })
  const [tagInput, setTagInput] = useState('')
  const [logMood, setLogMood] = useState(true)
  const moodEntries = useRemote<MoodEntry[]>(isNew ? '/v1/mood-entries' : null, true)
  const checkInLock = useCheckInLock(moodEntries.value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [restored, setRestored] = useState(() => isNew && prompt === null && !!readStorage<Draft | null>(DRAFT_KEY, null)?.body)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  // Autosave new entries so nothing is lost if the tab closes.
  useEffect(() => {
    if (!isNew) return
    const id = window.setTimeout(() => {
      if (draft.title || draft.body) writeStorage(DRAFT_KEY, draft)
    }, 400)
    return () => window.clearTimeout(id)
  }, [draft, isNew])

  // Grow the writing area with the text.
  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(220, el.scrollHeight)}px`
  }, [draft.body])

  const maxTags = draft.mood ? 4 : 5
  const addTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').replace(/\s+/g, '-').toLowerCase().slice(0, 40)
    if (clean && !draft.tags.includes(clean) && draft.tags.length < maxTags) setDraft({ ...draft, tags: [...draft.tags, clean] })
    setTagInput('')
  }

  const canSave = draft.title.trim().length > 0 && draft.body.trim().length > 0 && !busy

  async function save() {
    if (!canSave) return
    setBusy(true)
    setError('')
    try {
      const insights = serialize(draft.mood, draft.tags.slice(0, maxTags), parsed?.insights ?? [])
      if (entry) {
        await api(`/v1/journals/${entry.id}`, {
          method: 'PATCH',
          body: { topic: draft.title.trim(), reflection: draft.body.trim(), insights, version: entry.version },
        })
        toast(t('Entry updated', 'Jurnal diperbarui'), { tone: 'success' })
      } else {
        await api('/v1/journals', {
          method: 'POST',
          body: { topic: draft.title.trim(), reflection: draft.body.trim(), insights },
        })
        if (logMood && draft.mood && !checkInLock.locked) {
          await api('/v1/mood-entries', {
            method: 'POST',
            body: {
              label: draft.mood,
              occurred_at: new Date().toISOString(),
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
          }).catch(() => undefined)
        }
        clearStorage(DRAFT_KEY)
        toast(t('Journal saved', 'Jurnal tersimpan'), {
          tone: 'success',
          description: t('Thank you for taking a moment for yourself.', 'Terima kasih sudah meluangkan waktu untuk dirimu.'),
        })
      }
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Could not save. Try again.', 'Gagal menyimpan. Coba lagi.'))
      setBusy(false)
    }
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault()
          void save()
        }
      }}
    >
      {restored ? (
        <p className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-2.5 text-xs text-brown-dark">
          {t('We restored your unsaved draft.', 'Draf yang belum tersimpan sudah dipulihkan.')}
          <button
            type="button"
            className="font-semibold underline underline-offset-2"
            onClick={() => {
              clearStorage(DRAFT_KEY)
              setRestored(false)
              setDraft({ title: '', body: '', mood: null, tags: [] })
            }}
          >
            {t('Start fresh', 'Mulai baru')}
          </button>
        </p>
      ) : null}

      <fieldset>
        <legend className="text-sm font-medium text-brown-dark">{t('How are you feeling?', 'Bagaimana perasaanmu?')}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {moodScale.map((m) => {
            const active = draft.mood === m.value
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => setDraft({ ...draft, mood: active ? null : m.value })}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition',
                  active ? 'border-transparent text-white shadow-soft' : 'border-line bg-surface text-ink-secondary hover:border-line-strong',
                )}
                style={active ? { background: m.color } : undefined}
              >
                <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white/60" style={{ background: m.color }} aria-hidden="true" />
                {t(m.label)}
              </button>
            )
          })}
        </div>
      </fieldset>

      <label className="block">
        <span className="sr-only">{t('Title', 'Judul')}</span>
        <input
          data-autofocus
          value={draft.title}
          maxLength={MAX_TITLE}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          placeholder={t('Give today a title…', 'Beri judul untuk hari ini…')}
          className="w-full border-0 border-b border-line bg-transparent pb-3 font-serif text-[28px] leading-tight text-brown-dark placeholder:text-ink-faint focus:border-apricot focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="sr-only">{t('Your entry', 'Isi jurnal')}</span>
        <textarea
          ref={bodyRef}
          value={draft.body}
          maxLength={MAX_BODY}
          onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          placeholder={t(
            'Write freely. There is no wrong way to do this…',
            'Tulis dengan bebas. Tidak ada cara yang salah…',
          )}
          className="lined-paper w-full resize-none rounded-2xl border border-line bg-cream-tint px-5 py-4 text-[15px] leading-[1.9] text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/15"
        />
        <span className="mt-1.5 flex justify-between text-xs text-ink-muted">
          <span>
            {wordCount(draft.body)} {t('words', 'kata')} · Ctrl+Enter {t('to save', 'untuk simpan')}
          </span>
          <span className={cn(draft.body.length > MAX_BODY * 0.9 && 'text-terracotta-dark')}>
            {draft.body.length}/{MAX_BODY}
          </span>
        </span>
      </label>

      <div>
        <span className="text-sm font-medium text-brown-dark">{t('Tags', 'Tag')}</span>
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-2">
          {draft.tags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-brown-dark">
              #{tag}
              <button
                type="button"
                aria-label={t(`Remove ${tag}`, `Hapus ${tag}`)}
                onClick={() => setDraft({ ...draft, tags: draft.tags.filter((x) => x !== tag) })}
                className="rounded-full p-0.5 text-ink-muted hover:text-terracotta-dark"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {draft.tags.length < maxTags ? (
            <span className="flex min-w-[10rem] flex-1 items-center gap-1.5 px-1">
              <Hash className="h-3.5 w-3.5 text-ink-faint" aria-hidden="true" />
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault()
                    addTag()
                  }
                }}
                onBlur={addTag}
                placeholder={t('kuliah, family, sleep… then Enter', 'kuliah, keluarga, tidur… lalu Enter')}
                className="h-8 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
              />
            </span>
          ) : null}
        </div>
      </div>

      {isNew && draft.mood && checkInLock.locked ? (
        <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-ink-secondary">
          {t(
            `Your mood is saved with this entry. A separate mood check-in opens again in ${formatWait(checkInLock.remaining, t)} (one every 6 hours).`,
            `Mood-mu tersimpan bersama jurnal ini. Check-in mood terpisah bisa dilakukan lagi dalam ${formatWait(checkInLock.remaining, t)} (sekali setiap 6 jam).`,
          )}
        </p>
      ) : isNew && draft.mood ? (
        <label className="flex items-center gap-3 rounded-2xl bg-sage-soft/60 px-4 py-3 text-sm text-brown-dark">
          <input type="checkbox" className="h-4 w-4 accent-[#7C9070]" checked={logMood} onChange={(e) => setLogMood(e.target.checked)} />
          {t('Also save this feeling as a mood check-in', 'Simpan juga perasaan ini sebagai check-in mood')}
        </label>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-terracotta-dark">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">{t('Private to you. Never shared with guardians.', 'Hanya untukmu. Tidak pernah dibagikan ke pendamping.')}</p>
        <div className="flex gap-2">
          {onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel}>
              {t('Cancel', 'Batal')}
            </Button>
          ) : null}
          <Button type="submit" disabled={!canSave} loading={busy}>
            {isNew ? t('Save entry', 'Simpan jurnal') : t('Save changes', 'Simpan perubahan')}
          </Button>
        </div>
      </div>
    </form>
  )
}
