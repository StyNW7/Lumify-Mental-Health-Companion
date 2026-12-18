import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, NotebookPen, Smartphone, Sprout, Star, Trash2, Wind } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { DailyMotivation } from '../../components/dashboard/Wellbeing'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { useAuth } from '../../context/AuthContext'
import { greeting } from '../../lib/format'
import { readStorage, writeStorage } from '../../lib/storage'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import type { Journal } from '../../api/schema'
import { useRemote } from '../connected/state'
import { RemoteState } from '../connected/shared'

const BLOOM_EVERY = 5

/** One small digital-wellbeing habit per day. */
const challenges: Text[] = [
  { en: 'Keep your phone out of the bedroom tonight.', id: 'Jauhkan ponsel dari kamar tidur malam ini.' },
  { en: 'Eat one meal without any screen.', id: 'Makan satu kali tanpa layar sama sekali.' },
  { en: 'Turn off notifications for one app you do not need.', id: 'Matikan notifikasi satu aplikasi yang tidak kamu butuhkan.' },
  { en: 'Take a 10-minute walk without your phone.', id: 'Jalan kaki 10 menit tanpa ponsel.' },
  { en: 'Message a friend to ask how they really are.', id: 'Kirim pesan ke teman, tanyakan kabarnya yang sebenarnya.' },
  { en: 'Do your first hour of the day before opening social media.', id: 'Jalani satu jam pertama hari ini sebelum membuka media sosial.' },
  { en: 'Unfollow one account that makes you feel worse.', id: 'Berhenti mengikuti satu akun yang membuatmu merasa lebih buruk.' },
]

interface Win {
  id: string
  text: string
  at: string
}

const winPrompts: Text[] = [
  { en: 'What went okay today, even a little?', id: 'Apa yang berjalan cukup baik hari ini, walau sedikit?' },
  { en: 'What is one thing you handled today?', id: 'Satu hal apa yang berhasil kamu hadapi hari ini?' },
  { en: 'Who or what made today a bit lighter?', id: 'Siapa atau apa yang membuat hari ini sedikit lebih ringan?' },
  { en: 'What are you quietly proud of today?', id: 'Apa yang diam-diam kamu banggakan hari ini?' },
]

/**
 * A jar of small wins: one line about something that went okay. Kept on this
 * device, so it stays light and personal. Grows the "Grow" pillar without
 * repeating the breathing tools that live in Grounding & Breathing.
 */
function SmallWins() {
  const { user } = useAuth()
  const { t, locale } = useLang()
  const key = `lumify.wins.${user?.id ?? 'me'}`
  const [wins, setWins] = useState<Win[]>(() => readStorage<Win[]>(key, []))
  const [text, setText] = useState('')
  const [showAll, setShowAll] = useState(false)
  const today = new Date().toDateString()
  const todayCount = wins.filter((w) => new Date(w.at).toDateString() === today).length
  const save = (next: Win[]) => {
    setWins(next)
    writeStorage(key, next)
  }
  const add = () => {
    const value = text.trim()
    if (!value) return
    save([{ id: `${Date.now()}`, text: value.slice(0, 160), at: new Date().toISOString() }, ...wins].slice(0, 100))
    setText('')
  }
  const visible = showAll ? wins : wins.slice(0, 3)
  return (
    <Card padding="lg" className="flex flex-col">
      <p className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
        <Star className="h-4 w-4 text-custard-deep" aria-hidden="true" />
        {t('Small wins jar', 'Toples kemenangan kecil')}
        <span className="ml-auto rounded-full bg-custard-soft px-2.5 py-0.5 text-xs font-semibold text-brown tabular">
          {wins.length}
        </span>
      </p>
      <p className="mt-1 text-sm text-ink-secondary">{t(winPrompts[dayIndex() % winPrompts.length])}</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={160}
          placeholder={t('e.g. I finished one chapter', 'mis. Aku menyelesaikan satu bab')}
          aria-label={t('Your small win', 'Kemenangan kecilmu')}
          className="h-11 min-w-0 flex-1 rounded-2xl border border-line bg-background px-4 text-sm text-ink transition focus:border-apricot-300"
        />
        <Button type="submit" disabled={!text.trim()}>
          {t('Add', 'Tambah')}
        </Button>
      </form>
      {todayCount > 0 ? (
        <p className="mt-2 text-xs font-medium text-sage-deep">
          {t(`${todayCount} added today. That counts.`, `${todayCount} ditambahkan hari ini. Itu berarti.`)}
        </p>
      ) : null}
      {wins.length ? (
        <ul className="mt-4 space-y-2">
          {visible.map((w) => (
            <li key={w.id} className="group flex animate-fade-up items-start gap-3 rounded-2xl bg-cream-tint/70 px-3.5 py-2.5">
              <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-custard text-custard-deep" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-brown-dark">{w.text}</span>
                <span className="text-[11px] text-ink-muted">
                  {new Date(w.at).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
              </span>
              <button
                type="button"
                onClick={() => save(wins.filter((x) => x.id !== w.id))}
                className="rounded-lg p-1 text-ink-faint opacity-0 transition hover:text-terracotta-dark focus:opacity-100 group-hover:opacity-100"
                aria-label={t('Remove', 'Hapus')}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-5 text-center text-xs leading-relaxed text-ink-muted">
          {t('Your jar is empty for now. Wins can be tiny: drinking water, replying to one message, getting out of bed.', 'Toplesmu masih kosong. Kemenangan boleh kecil: minum air, membalas satu pesan, bangun dari tempat tidur.')}
        </p>
      )}
      {wins.length > 3 ? (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 self-start text-xs font-semibold text-brown transition-colors hover:text-apricot-700">
          {showAll ? t('Show less', 'Tampilkan lebih sedikit') : t(`See all ${wins.length}`, `Lihat semua ${wins.length}`)}
        </button>
      ) : null}
      <p className="mt-auto pt-4 text-[11px] text-ink-muted">{t('Saved on this device only.', 'Hanya tersimpan di perangkat ini.')}</p>
    </Card>
  )
}

function dayIndex(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0)
  return Math.floor((date.getTime() - start.getTime()) / 86400000)
}

function DailyChallenge() {
  const { t } = useLang()
  const today = new Date().toISOString().slice(0, 10)
  const [done, setDone] = useState(() => readStorage<string[]>('lumify.challenges.done', []))
  const isDone = done.includes(today)
  const streak = (() => {
    let n = 0
    const d = new Date()
    if (!isDone) d.setDate(d.getDate() - 1)
    while (done.includes(d.toISOString().slice(0, 10))) {
      n++
      d.setDate(d.getDate() - 1)
    }
    return n
  })()
  const toggle = () => {
    const next = isDone ? done.filter((x) => x !== today) : [...done.filter((x) => x >= new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10)), today]
    setDone(next)
    writeStorage('lumify.challenges.done', next)
  }
  return (
    <Card padding="lg" className="mb-5 flex flex-col gap-5 sm:flex-row sm:items-center">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-apricot-50 text-apricot-700">
        <Smartphone className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">
          {t('Today’s digital micro-challenge', 'Tantangan digital kecil hari ini')}
        </p>
        <p className="mt-1 text-[17px] font-semibold text-brown-dark">{t(challenges[dayIndex() % challenges.length])}</p>
        <p className="mt-1 text-xs text-ink-muted">
          {streak > 0 ? t(`${streak}-day streak. Keep it gentle.`, `${streak} hari berturut-turut. Tetap santai.`) : t('Small habits add up.', 'Kebiasaan kecil akan berarti.')}
        </p>
      </div>
      <Button variant={isDone ? 'secondary' : 'primary'} onClick={toggle} aria-pressed={isDone}>
        <Check className={cn('h-4 w-4', isDone && 'text-sage')} aria-hidden="true" />
        {isDone ? t('Done today', 'Selesai hari ini') : t('Mark as done', 'Tandai selesai')}
      </Button>
    </Card>
  )
}

/** Daily Motivation: a gentle note, a small habit, small wins and your growth so far. */
export default function MotivationPage() {
  const { user } = useAuth()
  const { t } = useLang()
  const journals = useRemote<Journal[]>('/v1/journals', true)
  const count = journals.value?.length ?? 0
  const blooms = Math.floor(count / BLOOM_EVERY)
  const toNext = BLOOM_EVERY - (count % BLOOM_EVERY)

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.preferredName ?? t('there', 'teman')}.`}
        description={t('Let’s take today one step at a time, together.', 'Mari jalani hari ini selangkah demi selangkah, bersama.')}
      />

      <DailyMotivation className="mb-5" />
      <DailyChallenge />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <SmallWins />

        <Card padding="lg" className="flex flex-col">
          <RemoteState remote={journals} />
          <p className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
            <Sprout className="h-4 w-4 text-sage" aria-hidden="true" />
            {t('Your resilience bloom', 'Bunga ketangguhanmu')}
          </p>
          <div className="mt-4 flex flex-1 items-center gap-5 lg:gap-8">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage-soft lg:h-52 lg:w-52">
              <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-surface" />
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
              <LumifyBear pose={blooms > 0 ? 'happy' : 'cute'} className="w-14 lg:w-28" />
            </div>
            <div>
              <p className="font-serif text-3xl text-brown-dark tabular lg:text-6xl">{count}</p>
              <p className="text-sm text-ink-secondary lg:text-lg">{t('reflections saved', 'refleksi tersimpan')}</p>
              <p className="mt-2 text-xs text-ink-muted lg:text-sm">
                {blooms > 0 ? `${blooms} ${t(blooms === 1 ? 'bloom' : 'blooms', 'mekar')} · ` : ''}
                {t(`${toNext} more to your next bloom`, `${toNext} lagi menuju mekar berikutnya`)}
              </p>
            </div>
          </div>
          <Link to="/app/user/journal" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brown transition-colors hover:text-apricot">
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
            {t('Write in your journal', 'Tulis di jurnalmu')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Card>
      </div>

      <Link
        to="/app/user/toolkit"
        className="group mt-5 flex items-center gap-4 rounded-3xl border border-line bg-gradient-to-r from-sage-soft/70 via-surface to-surface p-4 transition-all duration-300 ease-lumify hover:-translate-y-0.5 hover:border-apricot-200 hover:shadow-lift sm:p-5"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-soft text-sage-deep">
          <Wind className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-brown-dark">{t('Need to slow down first?', 'Perlu menenangkan diri dulu?')}</span>
          <span className="block text-xs text-ink-secondary">{t('Breathing and grounding exercises live in Grounding & Breathing.', 'Latihan napas dan grounding ada di Grounding & Napas.')}</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-brown transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>

      <p className="mt-8 text-center font-serif text-xl text-brown">
        {t('You are exactly where you need to be.', 'Kamu berada tepat di tempat yang kamu butuhkan.')}
      </p>
    </>
  )
}
