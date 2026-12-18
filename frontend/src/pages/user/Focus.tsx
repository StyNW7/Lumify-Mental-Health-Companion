import { useEffect, useId, useMemo, useState } from 'react'
import {
  BedDouble,
  CloudRain,
  Coffee,
  Droplets,
  Eye,
  Footprints,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SkipForward,
  Target,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Toggle } from '../../components/ui/Controls'
import type { FocusSession } from '../../api/schema'
import { useRemote } from '../connected/state'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { focusMinutes } from '../../lib/focus'
import { readStorage, writeStorage } from '../../lib/storage'
import { clock, presets, useFocusTimer } from '../../context/FocusTimerContext'
import type { Ambient } from '../../context/FocusTimerContext'
import { TimerRing, phaseColor, phaseText, RoundDots, currentRound } from '../../components/focus/FocusOverlays'

const breakIdeas: { icon: typeof Eye; text: Text }[] = [
  { icon: Eye, text: { en: 'Look at something 6 metres away for 20 seconds.', id: 'Lihat benda sejauh 6 meter selama 20 detik.' } },
  { icon: Droplets, text: { en: 'Drink a glass of water.', id: 'Minum segelas air.' } },
  { icon: Footprints, text: { en: 'Stand up, stretch, walk a little.', id: 'Berdiri, peregangan, jalan sebentar.' } },
  { icon: Coffee, text: { en: 'Leave your phone face-down until the break ends.', id: 'Telungkupkan ponselmu sampai jeda selesai.' } },
]

export default function FocusPage() {
  const { t, locale } = useLang()
  const timer = useFocusTimer()
  const { settings, updateSettings, phase, remaining, total, running, active, toggle, reset, skip, task, setTask, setImmersive, setMini, round, savedCount } = timer
  const remote = useRemote<FocusSession[]>('/v1/focus-sessions', true)
  const reloadSessions = remote.reload
  const sessions = remote.value
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    if (savedCount) reloadSessions()
  }, [savedCount, reloadSessions])

  // Space toggles the timer on this page too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, button, [role="dialog"]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle])

  const activePreset = presets.find(
    (p) => p.focus === settings.focus && p.short === settings.short && p.long === settings.long && p.rounds === settings.rounds,
  )?.key

  const today = focusMinutes(sessions, 1)
  const week = focusMinutes(sessions, 7)
  const todaySessions = (sessions ?? []).filter((s) => Date.now() - Date.parse(s.completed_at) < 86400000)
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
  const color = phaseColor[phase]
  const locked = active

  return (
    <>
      <PageHeader
        title={t('Focus timer', 'Timer fokus')}
        description={t(
          'Pomodoro-style focus blocks with real breaks away from the screen. Productive work without burning out.',
          'Blok fokus ala Pomodoro dengan jeda sungguhan jauh dari layar. Produktif tanpa kelelahan.',
        )}
        action={
          <Button variant="dark" onClick={() => setImmersive(true)}>
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
            {t('Full-screen focus', 'Fokus layar penuh')}
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Timer */}
        <Card padding="none" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl transition-colors duration-1000"
            style={{ background: `${color.main}26` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full blur-3xl transition-colors duration-1000"
            style={{ background: `${color.soft}33` }}
          />
          {/* Sizes follow the card (container query), not the screen: on wide screens the card is only half the page. */}
          <div className="relative p-4 [container-type:inline-size] sm:p-8">
            {/* Presets + settings */}
            <div className="flex items-start gap-2">
              <div
                role="radiogroup"
                aria-label={t('Timer preset', 'Preset timer')}
                className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-2xl border border-line bg-muted p-1 [@container(min-width:26rem)]:grid-cols-4"
              >
                {presets.map((p) => (
                  <PresetButton
                    key={p.key}
                    selected={activePreset === p.key}
                    disabled={locked}
                    label={t(p.label)}
                    detail={`${p.focus}/${p.short} ${t('min', 'mnt')}`}
                    onClick={() => updateSettings({ focus: p.focus, short: p.short, long: p.long, rounds: p.rounds })}
                  />
                ))}
                <PresetButton
                  selected={!activePreset}
                  disabled={locked}
                  label={t('Custom', 'Kustom')}
                  detail={!activePreset ? `${settings.focus}/${settings.short} ${t('min', 'mnt')}` : t('Your own', 'Atur sendiri')}
                  onClick={() => setShowSettings(true)}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                aria-expanded={showSettings}
                aria-controls="focus-settings"
                aria-label={t('Timer settings', 'Pengaturan timer')}
                title={t('Timer settings', 'Pengaturan timer')}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition',
                  showSettings
                    ? 'border-brown-dark bg-brown-dark text-cream'
                    : 'border-line bg-surface text-ink-secondary hover:text-brown-dark',
                )}
              >
                <Settings2 className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>

            {showSettings ? <SettingsPanel locked={locked} onClose={() => setShowSettings(false)} /> : null}

            {/* Phase pills */}
            <div className="mt-7 flex flex-wrap justify-center gap-1.5 sm:gap-2" aria-hidden="true">
              {(['focus', 'short', 'long'] as const).map((p) => (
                <span
                  key={p}
                  className={cn(
                    'whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                    phase === p ? 'text-white' : 'bg-muted text-ink-muted',
                  )}
                  style={phase === p ? { background: phaseColor[p].main } : undefined}
                >
                  {t(phaseText[p])}
                </span>
              ))}
            </div>

            <div className="mt-6 flex justify-center">
              <TimerRing size={300} stroke={12} progress={1 - remaining / total} phase={phase}>
                <span className="font-serif text-[56px] leading-none text-brown-dark tabular sm:text-[68px]">{clock(remaining)}</span>
                <span className="mt-2 flex items-center gap-2 text-xs text-ink-muted">
                  <RoundDots />
                  {t('Round', 'Putaran')} {currentRound(phase, round, settings.rounds)}/{settings.rounds}
                </span>
              </TimerRing>
            </div>

            {/* Task */}
            <label className="mx-auto mt-6 flex max-w-md items-center gap-2.5 rounded-2xl border border-line bg-surface/80 px-4 py-2.5 focus-within:border-apricot focus-within:ring-[3px] focus-within:ring-apricot/20">
              <Target className="h-4 w-4 shrink-0 text-apricot-700" aria-hidden="true" />
              <span className="sr-only">{t('What are you focusing on?', 'Apa yang sedang kamu kerjakan?')}</span>
              <input
                value={task}
                maxLength={80}
                onChange={(e) => setTask(e.target.value)}
                placeholder={t('What will you focus on? e.g. Thesis chapter 2', 'Fokus ke apa? mis. Bab 2 skripsi')}
                className="h-8 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
              />
            </label>

            {/* Controls */}
            <div className="mt-6 flex items-center justify-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={reset}
                aria-label={t('Reset', 'Ulang')}
                title={t('Reset', 'Ulang')}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary shadow-card transition hover:-translate-y-px hover:text-brown-dark"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={toggle}
                className="inline-flex h-14 min-w-[8.5rem] items-center justify-center gap-2 rounded-full px-6 text-base sm:min-w-[10rem] sm:px-8 font-semibold text-white shadow-lift transition hover:-translate-y-px hover:brightness-105 active:translate-y-0"
                style={{ background: `linear-gradient(180deg, ${color.soft}, ${color.main})` }}
              >
                {running ? <Pause className="h-5 w-5" fill="currentColor" /> : <Play className="h-5 w-5" fill="currentColor" />}
                {running
                  ? t('Pause', 'Jeda')
                  : active && remaining < total
                    ? t('Resume', 'Lanjutkan')
                    : phase === 'focus'
                      ? t('Start', 'Mulai')
                      : t('Start break', 'Mulai jeda')}
              </button>
              <button
                type="button"
                onClick={skip}
                aria-label={phase === 'focus' ? t('Skip to break', 'Lewati ke jeda') : t('End break', 'Akhiri jeda')}
                title={phase === 'focus' ? t('Skip to break', 'Lewati ke jeda') : t('End break', 'Akhiri jeda')}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary shadow-card transition hover:-translate-y-px hover:text-brown-dark"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <AmbientPicker />
              <button
                type="button"
                onClick={() => updateSettings({ sound: !settings.sound })}
                aria-pressed={settings.sound}
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:text-brown-dark"
              >
                {settings.sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {settings.sound ? t('Chime on', 'Bunyi aktif') : t('Chime off', 'Bunyi mati')}
              </button>
              <button
                type="button"
                disabled={!active}
                onClick={() => setMini(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:text-brown-dark disabled:opacity-40"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                {t('Mini player', 'Pemutar mini')}
              </button>
            </div>
            <p className="mt-4 text-center text-xs text-ink-muted">
              {t(
                'The timer keeps running when you open other pages. Press Space to pause or resume.',
                'Timer tetap berjalan saat kamu membuka halaman lain. Tekan Spasi untuk jeda atau lanjut.',
              )}
            </p>

            {phase !== 'focus' ? (
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {breakIdeas.map((idea) => (
                  <li key={idea.text.en} className="flex items-start gap-3 rounded-2xl border border-sage/25 bg-sage-soft/60 p-3.5 text-sm text-brown-dark">
                    <idea.icon className="mt-0.5 h-4 w-4 shrink-0 text-sage-deep" aria-hidden="true" />
                    {t(idea.text)}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Card>

        {/* Side */}
        <div className="flex flex-col gap-5">
          <Card padding="lg" className="flex flex-col xl:flex-1">
            <h2 className="text-[15px] font-semibold text-brown-dark">{t('Your focus', 'Fokusmu')}</h2>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <MiniStat value={today} label={t('min today', 'mnt hari ini')} />
              <MiniStat value={todaySessions.length} label={t('rounds today', 'putaran hari ini')} />
              <MiniStat value={week} label={t('min in 7 days', 'mnt 7 hari')} accent />
            </div>
            <div className="mt-6 flex h-32 items-end gap-2 xl:h-auto xl:min-h-32 xl:flex-1" role="img" aria-label={t('Focus minutes per day', 'Menit fokus per hari')}>
              {days.map((d, i) => (
                <div key={d.label + i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[10px] font-semibold text-ink-muted opacity-0 transition group-hover:opacity-100 tabular">{d.minutes}</span>
                  <span
                    className={cn('w-full max-w-[30px] rounded-lg transition-all', i === 6 ? 'bg-gradient-to-t from-apricot to-apricot-300' : 'bg-gradient-to-t from-brown-300 to-brown-200')}
                    style={{ height: `${Math.max(4, (d.minutes / peak) * 100)}%`, opacity: d.minutes ? 1 : 0.3 }}
                  />
                  <span className={cn('text-[10px]', i === 6 ? 'font-semibold text-brown-dark' : 'text-ink-muted')}>{d.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-ink-muted">{t('Each completed focus round is saved to your account.', 'Setiap putaran fokus yang selesai tersimpan di akunmu.')}</p>
          </Card>
          <WindDown />
        </div>
      </div>
    </>
  )
}

function MiniStat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className={cn('rounded-2xl p-3.5', accent ? 'bg-apricot-50' : 'bg-cream')}>
      <p className={cn('font-serif text-[28px] leading-none tabular', accent ? 'text-apricot-700' : 'text-brown-dark')}>{value}</p>
      <p className="mt-1 text-[11px] leading-tight text-ink-secondary">{label}</p>
    </div>
  )
}

function AmbientPicker() {
  const { settings, updateSettings } = useFocusTimer()
  const { t } = useLang()
  const options: { value: Ambient; label: Text; icon: typeof Waves | null }[] = [
    { value: 'off', label: { en: 'Silence', id: 'Hening' }, icon: null },
    { value: 'rain', label: { en: 'Rain', id: 'Hujan' }, icon: CloudRain },
    { value: 'brown', label: { en: 'Brown noise', id: 'Brown noise' }, icon: Waves },
  ]
  return (
    <div className="inline-flex items-center gap-0.5 rounded-full border border-line p-0.5" role="radiogroup" aria-label={t('Ambient sound', 'Suara latar')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={settings.ambient === o.value}
          onClick={() => updateSettings({ ambient: o.value })}
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition',
            settings.ambient === o.value ? 'bg-brown-dark text-cream' : 'text-ink-secondary hover:text-brown-dark',
          )}
        >
          {o.icon ? <o.icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          {t(o.label)}
        </button>
      ))}
    </div>
  )
}

function PresetButton({
  selected,
  disabled,
  label,
  detail,
  onClick,
}: {
  selected: boolean
  disabled: boolean
  label: string
  detail: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'min-w-0 rounded-xl px-2.5 py-2 text-center transition disabled:cursor-not-allowed disabled:opacity-50',
        selected ? 'bg-surface text-brown-dark shadow-card' : 'text-ink-secondary hover:bg-surface/50 hover:text-brown-dark',
      )}
    >
      <span className="block truncate text-sm font-semibold">{label}</span>
      <span className="block truncate text-[11px] text-ink-muted tabular">{detail}</span>
    </button>
  )
}

function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  disabled,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit: string
  disabled?: boolean
  onChange: (value: number) => void
}) {
  const id = useId()
  // A draft lets people clear the field and type a new number; it is checked on blur.
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  const commit = () => {
    if (draft === null) return
    const n = Math.round(Number(draft))
    if (draft.trim() !== '' && Number.isFinite(n)) onChange(clamp(n))
    setDraft(null)
  }
  const nudge = (direction: 1 | -1) => {
    // Steps land on round numbers: 25 → 30, 1 → 5.
    const next = direction > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step
    onChange(clamp(next))
  }
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-3">
      <label htmlFor={id} className="truncate text-xs font-medium text-ink-secondary">
        {label}
      </label>
      <div className="mt-1 flex items-baseline gap-1">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={draft ?? String(value)}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          }}
          style={{ width: `calc(${Math.max(1, (draft ?? String(value)).length)}ch + 6px)` }}
          className="min-w-0 rounded-lg bg-transparent text-2xl font-semibold text-brown-dark tabular [appearance:textfield] focus:outline-none focus-visible:ring-2 focus-visible:ring-apricot/40 disabled:opacity-60 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="shrink-0 text-xs text-ink-muted">{unit}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => nudge(-1)}
          aria-label={`${label} −${step}`}
          className="flex h-9 items-center justify-center rounded-xl bg-muted text-brown-dark transition hover:bg-muted-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={disabled || value >= max}
          onClick={() => nudge(1)}
          aria-label={`${label} +${step}`}
          className="flex h-9 items-center justify-center rounded-xl bg-muted text-brown-dark transition hover:bg-muted-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function SettingsPanel({ locked, onClose }: { locked: boolean; onClose: () => void }) {
  const { settings, updateSettings } = useFocusTimer()
  const { t } = useLang()
  const min = t('min', 'mnt')
  return (
    <section
      id="focus-settings"
      aria-label={t('Timer settings', 'Pengaturan timer')}
      className="mt-4 rounded-3xl border border-line bg-cream-tint/70 p-3 animate-fade-up sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <h2 className="text-sm font-semibold text-brown-dark">{t('Timer settings', 'Pengaturan timer')}</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-xs font-semibold text-ink-secondary transition hover:bg-muted hover:text-brown-dark"
        >
          {t('Done', 'Selesai')}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 [@container(min-width:34rem)]:grid-cols-4">
        <Stepper label={t('Focus', 'Fokus')} value={settings.focus} min={1} max={180} step={5} unit={min} disabled={locked} onChange={(v) => updateSettings({ focus: v })} />
        <Stepper label={t('Short break', 'Jeda singkat')} value={settings.short} min={1} max={60} unit={min} disabled={locked} onChange={(v) => updateSettings({ short: v })} />
        <Stepper label={t('Long break', 'Jeda panjang')} value={settings.long} min={1} max={90} step={5} unit={min} disabled={locked} onChange={(v) => updateSettings({ long: v })} />
        <Stepper label={t('Rounds', 'Putaran')} value={settings.rounds} min={1} max={10} unit="×" disabled={locked} onChange={(v) => updateSettings({ rounds: v })} />
      </div>
      <p className="mt-3 px-1 text-xs leading-relaxed text-ink-muted">
        {locked
          ? t('Reset the timer to change durations.', 'Ulang timer dulu untuk mengubah durasi.')
          : t(
              `A long break comes after every ${settings.rounds} focus rounds.`,
              `Jeda panjang datang setiap ${settings.rounds} putaran fokus.`,
            )}
      </p>
      <div className="mt-3 grid gap-2 [@container(min-width:34rem)]:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface px-3.5 py-3">
          <Toggle
            checked={settings.autoStartBreaks}
            onChange={(v) => updateSettings({ autoStartBreaks: v })}
            label={t('Start breaks automatically', 'Mulai jeda otomatis')}
          />
        </div>
        <div className="rounded-2xl border border-line bg-surface px-3.5 py-3">
          <Toggle
            checked={settings.autoStartFocus}
            onChange={(v) => updateSettings({ autoStartFocus: v })}
            label={t('Start next focus automatically', 'Mulai fokus berikutnya otomatis')}
          />
        </div>
      </div>
    </section>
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
          <h2 className="text-[15px] font-semibold text-brown-dark">{t('Digital sunset', 'Digital sunset')}</h2>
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
