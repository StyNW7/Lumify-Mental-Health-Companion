import { useEffect, useMemo, useRef, useState } from 'react'
import { BedDouble, Coffee, Droplets, Eye, Footprints, Moon, Pause, Play, RotateCcw, SkipForward, Timer } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { RadialProgress } from '../../components/ui/Controls'
import { BreathingCircle } from '../../components/dashboard/Grounding'
import { api } from '../../api/client'
import type { FocusSession } from '../../api/schema'
import { useRemote } from '../connected/state'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { focusMinutes } from '../../lib/focus'
import { readStorage, writeStorage } from '../../lib/storage'

type Phase = 'focus' | 'break'

const presets: { focus: number; rest: number; label: Text }[] = [
  { focus: 15, rest: 3, label: { en: 'Gentle', id: 'Ringan' } },
  { focus: 25, rest: 5, label: { en: 'Classic', id: 'Klasik' } },
  { focus: 50, rest: 10, label: { en: 'Deep work', id: 'Kerja dalam' } },
]

const breakIdeas: { icon: typeof Eye; text: Text }[] = [
  { icon: Eye, text: { en: 'Look at something 6 metres away for 20 seconds.', id: 'Lihat benda sejauh 6 meter selama 20 detik.' } },
  { icon: Droplets, text: { en: 'Drink a glass of water.', id: 'Minum segelas air.' } },
  { icon: Footprints, text: { en: 'Stand up, stretch, walk a little.', id: 'Berdiri, peregangan, jalan sebentar.' } },
  { icon: Coffee, text: { en: 'Leave your phone face-down until the break ends.', id: 'Telungkupkan ponselmu sampai jeda selesai.' } },
]

/** A soft two-note chime, made in the browser: no audio files needed. */
function chime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    ;[523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = ctx.currentTime + i * 0.25
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 1.3)
    })
    window.setTimeout(() => void ctx.close(), 2000)
  } catch {
    /* audio unavailable */
  }
}

function clock(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function FocusPage() {
  const { t, locale } = useLang()
  const [preset, setPreset] = useState(1)
  const [phase, setPhase] = useState<Phase>('focus')
  const [endAt, setEndAt] = useState<number | null>(null)
  const [paused, setPaused] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const remote = useRemote<FocusSession[]>('/v1/focus-sessions', true)
  const sessions = remote.value
  const reloadSessions = remote.reload
  const finished = useRef(false)

  const { focus, rest } = presets[preset]
  const total = (phase === 'focus' ? focus : rest) * 60
  const remaining =
    paused !== null ? paused : endAt ? Math.max(0, Math.round((endAt - now) / 1000)) : total
  const running = endAt !== null && paused === null

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [running])

  // Phase change when the clock reaches zero.
  useEffect(() => {
    if (!running || remaining > 0 || finished.current) return
    finished.current = true
    chime()
    if (phase === 'focus') {
      void api('/v1/focus-sessions', { method: 'POST', body: { minutes: focus } })
        .then(reloadSessions)
        .catch(() => {
          /* The timer still works; the session just is not counted. */
        })
      setPhase('break')
      setEndAt(Date.now() + rest * 60 * 1000)
    } else {
      setPhase('focus')
      setEndAt(null)
    }
    window.setTimeout(() => (finished.current = false), 1000)
  }, [running, remaining, phase, focus, rest, reloadSessions])

  // Show the countdown in the tab title while a session runs.
  useEffect(() => {
    const original = document.title
    if (endAt !== null) document.title = `${clock(remaining)} · ${phase === 'focus' ? t('Focus', 'Fokus') : t('Break', 'Jeda')} · Lumify`
    return () => {
      document.title = original
    }
  }, [remaining, phase, endAt, t])

  const start = () => {
    setNow(Date.now())
    if (paused !== null) {
      setEndAt(Date.now() + paused * 1000)
      setPaused(null)
    } else setEndAt(Date.now() + total * 1000)
  }
  const pause = () => setPaused(remaining)
  const reset = () => {
    setEndAt(null)
    setPaused(null)
    setPhase('focus')
  }
  const skip = () => {
    if (phase === 'focus') {
      setPhase('break')
      setPaused(null)
      setEndAt(Date.now() + rest * 60 * 1000)
    } else reset()
  }

  const today = focusMinutes(sessions, 1)
  const week = focusMinutes(sessions, 7)
  const days = useMemo(() => {
    const result: { label: string; minutes: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const day = new Date()
      day.setHours(0, 0, 0, 0)
      day.setDate(day.getDate() - i)
      const next = day.getTime() + 86400000
      result.push({
        label: day.toLocaleDateString(locale, { weekday: 'short' }),
        minutes: (sessions ?? [])
          .filter((s) => Date.parse(s.completed_at) >= day.getTime() && Date.parse(s.completed_at) < next)
          .reduce((a, s) => a + s.minutes, 0),
      })
    }
    return result
  }, [sessions, locale])
  const peak = Math.max(30, ...days.map((d) => d.minutes))

  return (
    <>
      <PageHeader
        eyebrow="Support"
        title={t('Focus & mindful breaks', 'Fokus & jeda sadar')}
        description={t(
          'Work in calm, focused blocks, then rest away from the screen. Good for productivity and for your mind.',
          'Bekerja dalam blok fokus yang tenang, lalu istirahat jauh dari layar. Baik untuk produktivitas dan pikiranmu.',
        )}
      />
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card padding="lg" className={cn('relative overflow-hidden', phase === 'break' && 'border-sage/30')}>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl transition-colors duration-700',
              phase === 'focus' ? 'bg-apricot-100/70' : 'bg-sage-soft',
            )}
          />
          <div className="relative">
            <div role="radiogroup" aria-label={t('Session length', 'Durasi sesi')} className="flex flex-wrap gap-2">
              {presets.map((p, i) => (
                <button
                  key={p.focus}
                  type="button"
                  role="radio"
                  aria-checked={preset === i}
                  disabled={endAt !== null}
                  onClick={() => setPreset(i)}
                  className={cn(
                    'rounded-full border px-4 py-2 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50',
                    preset === i ? 'border-brown-dark bg-brown-dark text-cream' : 'border-line bg-surface text-ink-secondary hover:border-line-strong',
                  )}
                >
                  {t(p.label)} · {p.focus}/{p.rest}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-center gap-6 md:flex-row md:justify-center md:gap-10">
              {phase === 'break' && running ? (
                <BreathingCircle />
              ) : (
                <RadialProgress
                  value={(1 - remaining / total) * 100}
                  size={220}
                  stroke={12}
                  tone={phase === 'focus' ? '#D4954D' : '#7C9070'}
                  label={<span className="font-serif text-[52px] leading-none text-brown-dark tabular">{clock(remaining)}</span>}
                  sublabel={phase === 'focus' ? t('focus time', 'waktu fokus') : t('break time', 'waktu jeda')}
                />
              )}
              <div className="text-center md:text-left">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                    phase === 'focus' ? 'bg-apricot-50 text-apricot-700' : 'bg-sage-soft text-sage-deep',
                  )}
                >
                  <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                  {phase === 'focus' ? t('Focus', 'Fokus') : `${t('Break', 'Jeda')} · ${clock(remaining)}`}
                </span>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-secondary" aria-live="polite">
                  {phase === 'focus'
                    ? running
                      ? t('One task. Notifications can wait.', 'Satu tugas. Notifikasi bisa menunggu.')
                      : t('Pick one task, silence notifications, then press start.', 'Pilih satu tugas, senyapkan notifikasi, lalu tekan mulai.')
                    : t('Step away from the screen. Breathe with the circle.', 'Menjauh dari layar. Bernapaslah mengikuti lingkaran.')}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
                  {running ? (
                    <Button onClick={pause} variant="dark">
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      {t('Pause', 'Berhenti sejenak')}
                    </Button>
                  ) : (
                    <Button onClick={start}>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      {paused !== null ? t('Resume', 'Lanjutkan') : t('Start', 'Mulai')}
                    </Button>
                  )}
                  <Button variant="secondary" onClick={skip} disabled={endAt === null && phase === 'focus'}>
                    <SkipForward className="h-4 w-4" aria-hidden="true" />
                    {phase === 'focus' ? t('To break', 'Ke jeda') : t('End break', 'Akhiri jeda')}
                  </Button>
                  <Button variant="ghost" onClick={reset}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    {t('Reset', 'Ulang')}
                  </Button>
                </div>
              </div>
            </div>

            {phase === 'break' && (
              <ul className="mt-8 grid gap-2.5 sm:grid-cols-2">
                {breakIdeas.map((idea) => (
                  <li key={idea.text.en} className="flex items-start gap-3 rounded-2xl border border-sage/25 bg-sage-soft/60 p-3.5 text-sm text-brown-dark">
                    <idea.icon className="mt-0.5 h-4 w-4 shrink-0 text-sage-deep" aria-hidden="true" />
                    {t(idea.text)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card padding="lg">
            <h2 className="text-lg font-semibold text-brown-dark">{t('Your focus this week', 'Fokusmu minggu ini')}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-cream p-4">
                <p className="font-serif text-[32px] leading-none text-brown-dark tabular">{today}</p>
                <p className="mt-1 text-xs text-ink-secondary">{t('minutes today', 'menit hari ini')}</p>
              </div>
              <div className="rounded-2xl bg-apricot-50 p-4">
                <p className="font-serif text-[32px] leading-none text-apricot-700 tabular">{week}</p>
                <p className="mt-1 text-xs text-ink-secondary">{t('minutes in 7 days', 'menit dalam 7 hari')}</p>
              </div>
            </div>
            <div className="mt-6 flex h-28 items-end gap-2" role="img" aria-label={t('Focus minutes per day', 'Menit fokus per hari')}>
              {days.map((d) => (
                <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span
                    className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-apricot to-apricot-300"
                    style={{ height: `${Math.max(4, (d.minutes / peak) * 100)}%`, opacity: d.minutes ? 1 : 0.25 }}
                  />
                  <span className="text-[10px] text-ink-muted">{d.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-ink-muted">{t('Completed sessions are saved to your account.', 'Sesi yang selesai tersimpan di akunmu.')}</p>
          </Card>
          <WindDown />
        </div>
      </div>
    </>
  )
}

/** Digital sunset: when to put screens away before bed. */
function WindDown() {
  const { t, locale } = useLang()
  const [bedtime, setBedtime] = useState(() => readStorage<string>('lumify.bedtime', '22:30'))
  useEffect(() => writeStorage('lumify.bedtime', bedtime), [bedtime])
  const [h, m] = bedtime.split(':').map(Number)
  const sunset = new Date()
  sunset.setHours(h, (m || 0) - 45, 0, 0)
  const sunsetLabel = sunset.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  return (
    <Card padding="lg" className="bg-gradient-to-br from-cream to-surface">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brown-dark text-cream">
          <Moon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-brown-dark">{t('Digital sunset', 'Digital sunset')}</h2>
          <p className="text-sm text-ink-secondary">
            {t('Screens off 45 minutes before bed helps you sleep deeper.', 'Layar mati 45 menit sebelum tidur membantumu tidur lebih nyenyak.')}
          </p>
        </div>
      </div>
      <label className="mt-5 flex items-center justify-between gap-3 text-sm font-medium text-brown-dark">
        <span className="flex items-center gap-2">
          <BedDouble className="h-4 w-4 text-apricot-700" aria-hidden="true" />
          {t('My bedtime', 'Jam tidurku')}
        </span>
        <input
          type="time"
          value={bedtime}
          onChange={(e) => e.target.value && setBedtime(e.target.value)}
          className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink"
        />
      </label>
      <p className="mt-4 rounded-2xl border border-apricot-200 bg-apricot-50 p-4 text-sm leading-relaxed text-brown-dark">
        {t('Start winding down at', 'Mulai bersiap tidur pukul')} <strong className="tabular">{sunsetLabel}</strong>.{' '}
        {t('Dim the lights, set the phone aside, and try a 2-minute body scan.', 'Redupkan lampu, letakkan ponsel, dan coba body scan 2 menit.')}
      </p>
    </Card>
  )
}
