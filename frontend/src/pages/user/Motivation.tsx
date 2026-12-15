import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, NotebookPen, Smartphone, Sprout, Wind } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { DailyMotivation } from '../../components/dashboard/Wellbeing'
import { BreathingCircle } from '../../components/dashboard/Grounding'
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

/** Daily Motivation: a gentle note, a one-minute breath and your growth so far. */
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
        eyebrow={t('Support · Daily motivation', 'Support · Motivasi harian')}
        title={`${greeting()}, ${user?.preferredName ?? t('there', 'teman')}.`}
        description={t('Let’s take today one step at a time, together.', 'Mari jalani hari ini selangkah demi selangkah, bersama.')}
      />

      <DailyMotivation className="mb-5" />
      <DailyChallenge />

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card padding="lg" className="text-center">
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-brown-dark">
            <Wind className="h-4 w-4 text-apricot" aria-hidden="true" />
            {t('Take a 1-minute breath', 'Ambil napas 1 menit')}
          </p>
          <BreathingCircle minutes={1} />
        </Card>

        <Card padding="lg" className="flex flex-col">
          <RemoteState remote={journals} />
          <p className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
            <Sprout className="h-4 w-4 text-sage" aria-hidden="true" />
            {t('Your resilience bloom', 'Bunga ketangguhanmu')}
          </p>
          <div className="mt-4 flex flex-1 items-center gap-5">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage-soft">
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
              <LumifyBear pose={blooms > 0 ? 'happy' : 'cute'} className="w-14" />
            </div>
            <div>
              <p className="font-serif text-3xl text-brown-dark tabular">{count}</p>
              <p className="text-sm text-ink-secondary">{t('reflections saved', 'refleksi tersimpan')}</p>
              <p className="mt-2 text-xs text-ink-muted">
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

      <p className="mt-8 text-center font-serif text-xl text-brown">
        {t('You are exactly where you need to be.', 'Kamu berada tepat di tempat yang kamu butuhkan.')}
      </p>
    </>
  )
}
