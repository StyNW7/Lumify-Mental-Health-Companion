import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock3, Lock } from 'lucide-react'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { Burst } from '../../components/ui/Burst'
import { moodScale } from '../../lib/mood'
import { api, ApiError } from '../../api/client'
import type { MoodEntry } from '../../api/schema'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { PrivacyNote } from '../../components/ui/Feedback'
import { cn } from '../../lib/cn'
import { readStorage, writeStorage } from '../../lib/storage'
import { Feedback } from './shared'
import { useAction, words } from './state'
import { useLang } from '../../i18n'

const options = [
  { label: 'very_low', pose: 'sad' },
  { label: 'low', pose: 'sad' },
  { label: 'neutral', pose: 'neutral' },
  { label: 'good', pose: 'happy' },
  { label: 'very_good', pose: 'cute' },
  { label: 'unknown', pose: 'thinking' },
] as const

/** Matches the server rule: one manual check-in every six hours. */
export const CHECKIN_COOLDOWN_MS = 6 * 60 * 60 * 1000
const LAST_KEY = 'lumify.checkin.last'

/** When the last manual check-in was saved (server time), from the list or this device. */
export function lastCheckIn(entries?: MoodEntry[] | null): { at: number; label: MoodEntry['label'] } | null {
  const fromList = (entries ?? [])
    .filter((m) => m.source === 'check_in')
    .map((m) => ({ at: Date.parse(m.created_at), label: m.label }))
    .sort((a, b) => b.at - a.at)[0]
  const local = readStorage<{ at: number; label: MoodEntry['label'] } | null>(LAST_KEY, null)
  if (!entries) return local
  // The list wins once it has loaded; the local copy only bridges the reload gap.
  if (local && Date.now() - local.at < 60_000 && (!fromList || local.at > fromList.at)) return local
  return fromList ?? null
}

export function useCheckInLock(entries?: MoodEntry[] | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const last = lastCheckIn(entries)
  const opensAt = last ? last.at + CHECKIN_COOLDOWN_MS : 0
  const remaining = Math.max(0, opensAt - now)
  return { last, opensAt, remaining, locked: remaining > 0, refresh: () => setNow(Date.now()) }
}

/** After a check-in, one gentle next step that fits how the person feels (Detect → Support → Grow). */
const nextStep: Record<MoodEntry['label'], { en: string; id: string; to: string; cta: { en: string; id: string } }> = {
  very_low: { en: 'Thank you for being honest. Want to breathe together for a minute?', id: 'Terima kasih sudah jujur. Mau bernapas bersama satu menit?', to: '/app/user/toolkit/breathe', cta: { en: 'Breathe with me', id: 'Bernapas bersamaku' } },
  low: { en: 'Heavy days pass easier when said out loud. Lumify is listening.', id: 'Hari berat lebih ringan saat diceritakan. Lumify siap mendengar.', to: '/app/user/lumify', cta: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' } },
  neutral: { en: 'An okay day is a fine day. A short focus block can keep it steady.', id: 'Hari yang biasa itu cukup. Blok fokus singkat bisa menjaganya tetap stabil.', to: '/app/user/focus', cta: { en: 'Start focus', id: 'Mulai fokus' } },
  good: { en: 'Glad to hear it. What made today good? Keep it for later.', id: 'Senang mendengarnya. Apa yang membuat hari ini baik? Simpan untuk nanti.', to: '/app/user/journal?write=1', cta: { en: 'Write it down', id: 'Tuliskan' } },
  very_good: { en: 'A bright day! Note what helped, so you can find it again.', id: 'Hari yang cerah! Catat apa yang membantu, agar bisa kamu temukan lagi.', to: '/app/user/journal?write=1', cta: { en: 'Write it down', id: 'Tuliskan' } },
  unknown: { en: 'Not sure is a real answer. Naming small things can help.', id: '“Tidak yakin” juga jawaban. Menamai hal kecil bisa membantu.', to: '/app/user/toolkit', cta: { en: 'Try a grounding exercise', id: 'Coba latihan grounding' } },
}

export function formatWait(ms: number, t: (en: string, id: string) => string) {
  const total = Math.max(1, Math.ceil(ms / 60000))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return t(`${m} min`, `${m} menit`)
  return t(`${h}h ${String(m).padStart(2, '0')}m`, `${h} jam ${m} menit`)
}

export function CheckIn({
  onSaved,
  entries,
  compact = false,
}: {
  onSaved: () => void
  entries?: MoodEntry[] | null
  /** Smaller layout for nesting inside another card (the home hero). */
  compact?: boolean
}) {
  const [selected, setSelected] = useState<MoodEntry['label'] | null>(null)
  const [celebrate, setCelebrate] = useState(0)
  const action = useAction()
  const { t, locale } = useLang()
  const lock = useCheckInLock(entries)
  const progress = lock.locked ? 1 - lock.remaining / CHECKIN_COOLDOWN_MS : 1

  return (
    <Card
      padding={compact ? 'md' : 'lg'}
      tone="cream"
      className={cn('mesh-warm relative overflow-hidden', compact ? 'shadow-card' : 'mb-5')}
    >
      <Burst trigger={celebrate} colors={[...moodScale.map((m) => m.color), '#E9A6A0']} />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">
            {compact ? t('Mood check-up', 'Cek suasana hati') : t('Quick check-in', 'Check-in cepat')}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {compact
              ? t('How are you feeling right now?', 'Bagaimana perasaanmu saat ini?')
              : t(
                  'How are you feeling right now? One check-in every 6 hours keeps your record honest.',
                  'Bagaimana perasaanmu saat ini? Satu check-in setiap 6 jam agar catatanmu tetap jujur.',
                )}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
            lock.locked ? 'bg-surface/80 text-brown-dark ring-1 ring-line' : 'bg-sage-soft text-sage-deep',
          )}
        >
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          {lock.locked ? t(`Opens in ${formatWait(lock.remaining, t)}`, `Buka lagi dalam ${formatWait(lock.remaining, t)}`) : t('Open now', 'Bisa check-in')}
        </span>
      </div>

      {lock.locked && lock.last ? (
        <div className={cn('relative flex animate-scale-in flex-col gap-4 rounded-3xl border border-line bg-surface/80 sm:flex-row sm:items-center', compact ? 'mt-4 p-4' : 'mt-5 p-5')}>
          <div className={cn('flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-cream', celebrate > 0 && 'animate-bear-pop')}>
            <LumifyBear pose={options.find((o) => o.label === lock.last!.label)?.pose ?? 'neutral'} className="w-16" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Already checked in', 'Sudah check-in')}
            </p>
            <p className="mt-1 text-lg font-semibold text-brown-dark">
              {words(lock.last.label)} ·{' '}
              <span className="font-normal text-ink-secondary">
                {new Date(lock.last.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
              </span>
            </p>
            <p className="mt-0.5 text-sm text-ink-secondary">
              {t('Your next check-in opens at', 'Check-in berikutnya dibuka pukul')}{' '}
              <b className="text-brown-dark">
                {new Date(lock.opensAt).toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
              </b>
              . {t('Meanwhile, journaling or a breathing break still helps.', 'Sementara itu, menulis jurnal atau jeda napas tetap membantu.')}
            </p>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={t('Time until the next check-in', 'Waktu menuju check-in berikutnya')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
            >
              <span className="block h-full rounded-full bg-apricot transition-all duration-600" style={{ width: `${progress * 100}%` }} />
            </div>
            <Link
              to={nextStep[lock.last.label].to}
              className="group mt-3 flex items-center gap-3 rounded-2xl bg-cream/80 px-3.5 py-2.5 text-sm text-brown transition-colors hover:bg-apricot-50"
            >
              <span className="min-w-0 flex-1">{t(nextStep[lock.last.label])}</span>
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-apricot-800">
                {t(nextStep[lock.last.label].cta)}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      ) : (
        <div className={cn('relative grid gap-2.5', compact ? 'mt-4 grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 2xl:grid-cols-6' : 'mt-5 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6')}>
          {options.map(({ label, pose }) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected === label}
              disabled={action.busy}
              onClick={() => setSelected(label)}
              className={cn(
                'group flex flex-col items-center justify-center rounded-2xl border transition-all duration-300 ease-lumify focus-visible:ring-2 focus-visible:ring-apricot active:scale-95',
                compact ? 'gap-1.5 px-2 py-2.5' : 'min-h-24 gap-3 px-3 py-4',
                selected === label
                  ? 'border-apricot bg-surface shadow-card ring-2 ring-apricot/20'
                  : cn('border-custard/40 bg-surface/50 hover:-translate-y-0.5 hover:bg-surface hover:shadow-card', selected && 'opacity-70 hover:opacity-100'),
              )}
            >
              <div
                key={selected === label ? 'on' : 'off'}
                className={cn(
                  'flex items-center justify-center transition-transform duration-300 ease-lumify',
                  compact ? 'h-11' : 'h-16',
                  selected === label ? 'animate-bear-pop' : 'group-hover:-rotate-3 group-hover:scale-105',
                )}
              >
                <LumifyBear pose={pose} className={compact ? (pose === 'thinking' ? 'w-9' : 'w-11') : pose === 'thinking' ? 'w-12' : 'w-16'} />
              </div>
              <span className={cn('font-medium text-brown-dark', compact ? 'text-xs' : 'text-sm')}>{words(label)}</span>
            </button>
          ))}
        </div>
      )}

      <div className={cn('relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', compact ? 'mt-4' : 'mt-5')}>
        <PrivacyNote>
          {t('Check-ins are private. Guardians only see what you choose to share.', 'Check-in bersifat privat. Pendamping hanya melihat yang kamu pilih untuk dibagikan.')}
        </PrivacyNote>
        {lock.locked ? null : (
          <Button
            type="button"
            disabled={!selected}
            loading={action.busy}
            onClick={() =>
              void action.run(async () => {
                try {
                  await api('/v1/mood-entries', {
                    method: 'POST',
                    body: {
                      label: selected,
                      occurred_at: new Date().toISOString(),
                      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    },
                  })
                } catch (e) {
                  // Another tab or device checked in first: show the lock instead of an error.
                  if (e instanceof ApiError && e.code === 'checkin_cooldown') onSaved()
                  throw e
                }
                if (selected) writeStorage(LAST_KEY, { at: Date.now(), label: selected })
                setSelected(null)
                setCelebrate((n) => n + 1)
                lock.refresh()
                onSaved()
              }, t('Check-in saved. See you in 6 hours.', 'Check-in tersimpan. Sampai jumpa 6 jam lagi.'))
            }
          >
            {t('Save check-in', 'Simpan check-in')}
          </Button>
        )}
      </div>
      <div className="relative mt-3">
        <Feedback {...action} />
      </div>
    </Card>
  )
}
