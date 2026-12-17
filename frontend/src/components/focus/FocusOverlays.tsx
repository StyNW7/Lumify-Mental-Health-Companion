import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  CloudRain,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react'
import { clock, useFocusTimer } from '../../context/FocusTimerContext'
import type { FocusPhase } from '../../context/FocusTimerContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'

export const phaseText: Record<FocusPhase, Text> = {
  focus: { en: 'Focus', id: 'Fokus' },
  short: { en: 'Short break', id: 'Jeda singkat' },
  long: { en: 'Long break', id: 'Jeda panjang' },
}

export const phaseColor: Record<FocusPhase, { main: string; soft: string; glow: string }> = {
  focus: { main: '#D4954D', soft: '#E9C99C', glow: 'rgba(212,149,77,0.55)' },
  short: { main: '#7C9070', soft: '#B9C9AC', glow: 'rgba(124,144,112,0.55)' },
  long: { main: '#7D7AA8', soft: '#B9B6DA', glow: 'rgba(125,122,168,0.55)' },
}

/** Big progress ring, shared by the page and the full-screen view. */
export function TimerRing({
  size,
  stroke,
  progress,
  phase,
  track = 'rgb(var(--c-muted-deep))',
  children,
}: {
  size: number
  stroke: number
  progress: number
  phase: FocusPhase
  track?: string
  children?: React.ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, progress))
  const color = phaseColor[phase]
  const angle = pct * 2 * Math.PI - Math.PI / 2
  return (
    <div className="relative flex aspect-square items-center justify-center" style={{ width: size, maxWidth: '100%' }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`ring-${phase}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color.soft} />
            <stop offset="100%" stopColor={color.main} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: track }} strokeWidth={stroke} />
        {/* minute ticks */}
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * 2 * Math.PI
          const inner = r - stroke * 1.4
          const outer = r - stroke * (i % 5 === 0 ? 2.3 : 1.85)
          return (
            <line
              key={i}
              x1={size / 2 + Math.cos(a) * inner}
              y1={size / 2 + Math.sin(a) * inner}
              x2={size / 2 + Math.cos(a) * outer}
              y2={size / 2 + Math.sin(a) * outer}
              strokeWidth={i % 5 === 0 ? 2 : 1}
              strokeLinecap="round"
              style={{ stroke: track, opacity: 0.9 }}
            />
          )
        })}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${phase})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${pct * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          opacity={pct > 0.001 ? 1 : 0}
          style={{ transition: 'stroke-dasharray 0.35s linear' }}
        />
        {pct > 0.001 ? (
          <circle
            cx={size / 2 + Math.cos(angle) * r}
            cy={size / 2 + Math.sin(angle) * r}
            r={stroke * 0.85}
            fill="#fff"
            stroke={color.main}
            strokeWidth={stroke * 0.45}
            style={{ filter: `drop-shadow(0 0 8px ${color.glow})` }}
          />
        ) : null}
      </svg>
      <div className="relative flex flex-col items-center text-center">{children}</div>
    </div>
  )
}

export function currentRound(phase: FocusPhase, round: number, rounds: number) {
  if (phase === 'focus') return (round % rounds) + 1
  if (phase === 'long') return rounds
  return round % rounds || rounds
}

function RoundDots({ light }: { light?: boolean }) {
  const { settings, round, phase } = useFocusTimer()
  const inCycle = round % settings.rounds
  const filled = phase === 'long' ? settings.rounds : inCycle
  return (
    <span className="flex items-center gap-1.5" aria-label={`${filled}/${settings.rounds}`}>
      {Array.from({ length: settings.rounds }, (_, i) => (
        <span
          key={i}
          className={cn('h-2 w-2 rounded-full transition-colors', i < filled ? '' : light ? 'bg-white/20' : 'bg-line-strong')}
          style={i < filled ? { background: phaseColor.focus.main } : undefined}
        />
      ))}
    </span>
  )
}
export { RoundDots }

/** Distraction-free full-screen timer. */
export function FocusImmersive() {
  const timer = useFocusTimer()
  const { t } = useLang()
  const { immersive, setImmersive, setMini, phase, remaining, total, running, toggle, reset, skip, task, settings, updateSettings, round } = timer

  useEffect(() => {
    if (!immersive) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code === 'Space') {
        e.preventDefault()
        toggle()
      } else if (e.key === 'Escape') setImmersive(false)
    }
    window.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [immersive, toggle, setImmersive])

  if (!immersive) return null
  const color = phaseColor[phase]
  const progress = 1 - remaining / total
  const ambientNext = settings.ambient === 'off' ? 'rain' : settings.ambient === 'rain' ? 'brown' : 'off'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Full-screen focus timer', 'Timer fokus layar penuh')}
      className="fixed inset-0 z-[120] flex flex-col overflow-hidden bg-[#17120e] text-[#f6efe4] animate-fade-in"
    >
      {/* Ambient aurora */}
      <div aria-hidden="true" className="aurora-hue pointer-events-none absolute inset-0">
        <span
          className="aurora-roam-a absolute -left-[20%] -top-[20%] h-[70vh] w-[70vh] rounded-full blur-[110px] transition-colors duration-1000"
          style={{ background: color.glow }}
        />
        <span
          className="aurora-roam-b absolute -bottom-[25%] -right-[20%] h-[80vh] w-[80vh] rounded-full blur-[130px] transition-colors duration-1000 [animation-delay:-11s]"
          style={{ background: color.main, opacity: 0.45 }}
        />
        <span
          className="aurora-roam-c absolute -bottom-[15%] -left-[15%] h-[55vh] w-[55vh] rounded-full blur-[100px] transition-colors duration-1000 [animation-delay:-6s]"
          style={{ background: color.soft, opacity: 0.35 }}
        />
        <span
          className="aurora-roam-a absolute -right-[15%] top-[10%] h-[50vh] w-[50vh] rounded-full blur-[100px] transition-colors duration-1000 [animation-delay:-17s] [animation-direction:reverse]"
          style={{ background: color.glow, opacity: 0.5 }}
        />
        <span className="grain absolute inset-0" />
      </div>

      {/* Top bar */}
      <div className="relative flex items-center justify-between gap-3 px-5 py-4 sm:px-8 sm:py-6">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm font-semibold backdrop-blur"
            style={{ color: color.soft }}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: color.main }} />
            {t(phaseText[phase])}
          </span>
          <span className="hidden items-center gap-2 text-xs text-white/60 sm:flex">
            <RoundDots light />
            {t('Round', 'Putaran')} {currentRound(phase, round, settings.rounds)}/{settings.rounds}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <ImmersiveIcon
            label={
              settings.ambient === 'off'
                ? t('Ambient sound: off', 'Suara latar: mati')
                : settings.ambient === 'rain'
                  ? t('Ambient sound: rain', 'Suara latar: hujan')
                  : t('Ambient sound: brown noise', 'Suara latar: brown noise')
            }
            onClick={() => updateSettings({ ambient: ambientNext })}
            active={settings.ambient !== 'off'}
          >
            {settings.ambient === 'brown' ? <Waves className="h-[18px] w-[18px]" /> : <CloudRain className="h-[18px] w-[18px]" />}
          </ImmersiveIcon>
          <ImmersiveIcon
            label={settings.sound ? t('Chime on', 'Bunyi aktif') : t('Chime off', 'Bunyi mati')}
            onClick={() => updateSettings({ sound: !settings.sound })}
            active={settings.sound}
          >
            {settings.sound ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
          </ImmersiveIcon>
          <ImmersiveIcon
            label={t('Minimize', 'Perkecil')}
            onClick={() => {
              setImmersive(false)
              setMini(true)
            }}
          >
            <Minimize2 className="h-[18px] w-[18px]" />
          </ImmersiveIcon>
          <ImmersiveIcon label={t('Exit full screen', 'Keluar layar penuh')} onClick={() => setImmersive(false)}>
            <X className="h-[18px] w-[18px]" />
          </ImmersiveIcon>
        </div>
      </div>

      {/* Timer */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-6">
        <p className="mb-6 max-w-xl text-center text-base text-white/70 sm:text-lg">
          {phase === 'focus'
            ? task
              ? <>{t('Working on', 'Sedang mengerjakan')} <span className="font-semibold text-white">{task}</span></>
              : t('One task. Everything else can wait.', 'Satu tugas. Yang lain bisa menunggu.')
            : t('Step away from the screen. Stretch, drink some water, look far away.', 'Menjauh dari layar. Regangkan badan, minum air, lihat ke kejauhan.')}
        </p>
        <TimerRing size={Math.min(520, typeof window !== 'undefined' ? Math.min(window.innerWidth - 48, window.innerHeight - 280) : 420)} stroke={10} progress={progress} phase={phase} track="rgba(255,255,255,0.10)">
          <span
            className="font-serif leading-none tracking-tight tabular"
            style={{ fontSize: 'clamp(72px, 14vmin, 168px)', textShadow: `0 0 60px ${color.glow}` }}
            aria-live="off"
          >
            {clock(remaining)}
          </span>
          <span className="mt-3 text-sm uppercase tracking-[0.3em] text-white/50">
            {running ? t('in progress', 'berjalan') : t('paused', 'dijeda')}
          </span>
        </TimerRing>
      </div>

      {/* Controls */}
      <div className="relative flex items-center justify-center gap-5 pb-10 pt-4 sm:pb-14">
        <ImmersiveIcon label={t('Reset', 'Ulang')} onClick={reset} large>
          <RotateCcw className="h-5 w-5" />
        </ImmersiveIcon>
        <button
          type="button"
          onClick={toggle}
          aria-label={running ? t('Pause', 'Jeda') : t('Start', 'Mulai')}
          className="flex h-20 w-20 items-center justify-center rounded-full text-[#17120e] shadow-[0_10px_40px_rgba(0,0,0,0.35)] transition-transform duration-200 hover:scale-105 active:scale-95"
          style={{ background: `linear-gradient(160deg, ${color.soft}, ${color.main})` }}
        >
          {running ? <Pause className="h-8 w-8" fill="currentColor" /> : <Play className="ml-1 h-8 w-8" fill="currentColor" />}
        </button>
        <ImmersiveIcon label={phase === 'focus' ? t('Skip to break', 'Lewati ke jeda') : t('End break', 'Akhiri jeda')} onClick={skip} large>
          <SkipForward className="h-5 w-5" />
        </ImmersiveIcon>
      </div>
      <p className="relative pb-5 text-center text-xs text-white/35">
        {t('Space to pause or resume · Esc to exit', 'Spasi untuk jeda/lanjut · Esc untuk keluar')}
      </p>
    </div>,
    document.body,
  )
}

function ImmersiveIcon({
  label,
  onClick,
  children,
  active,
  large,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
  active?: boolean
  large?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'flex items-center justify-center rounded-full border border-white/10 backdrop-blur transition hover:bg-white/15',
        large ? 'h-14 w-14' : 'h-10 w-10',
        active ? 'bg-white/15 text-white' : 'bg-white/5 text-white/70',
      )}
    >
      {children}
    </button>
  )
}

/** Floating mini timer: keeps the session visible on every page. */
export function FocusMini() {
  const { active, mini, setMini, immersive, setImmersive, phase, remaining, total, running, toggle, task } = useFocusTimer()
  const { pathname } = useLocation()
  const { t } = useLang()
  const onFocusPage = pathname === '/app/user/focus'
  if (!active || immersive || (onFocusPage && !mini)) return null
  const color = phaseColor[phase]
  const progress = 1 - remaining / total
  return (
    <div
      role="region"
      aria-label={t('Focus timer', 'Timer fokus')}
      className="fixed bottom-[9.5rem] right-4 z-50 flex items-center gap-3 rounded-[22px] border border-line bg-surface/95 py-2 pl-2 pr-2.5 shadow-float backdrop-blur-xl animate-scale-in lg:bottom-24 lg:right-6"
    >
      <button
        type="button"
        onClick={toggle}
        aria-label={running ? t('Pause', 'Jeda') : t('Resume', 'Lanjutkan')}
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
      >
        <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="none" strokeWidth="4" style={{ stroke: 'rgb(var(--c-muted-deep))' }} />
          <circle
            cx="24"
            cy="24"
            r="21"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            stroke={color.main}
            strokeDasharray={`${progress * 132} 132`}
          />
        </svg>
        {running ? <Pause className="h-4 w-4 text-brown-dark" fill="currentColor" /> : <Play className="ml-0.5 h-4 w-4 text-brown-dark" fill="currentColor" />}
      </button>
      <Link to="/app/user/focus" className="min-w-0" onClick={() => setMini(false)}>
        <p className="text-[11px] font-semibold uppercase tracking-eyebrow" style={{ color: color.main }}>
          {t(phaseText[phase])}
        </p>
        <p className="font-serif text-2xl leading-none text-brown-dark tabular">{clock(remaining)}</p>
        {task ? <p className="mt-0.5 max-w-[9rem] truncate text-[11px] text-ink-muted">{task}</p> : null}
      </Link>
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setImmersive(true)}
          aria-label={t('Full screen', 'Layar penuh')}
          title={t('Full screen', 'Layar penuh')}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition hover:bg-muted hover:text-brown-dark"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        {onFocusPage ? (
          <button
            type="button"
            onClick={() => setMini(false)}
            aria-label={t('Hide mini timer', 'Sembunyikan timer mini')}
            title={t('Hide mini timer', 'Sembunyikan timer mini')}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition hover:bg-muted hover:text-brown-dark"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  )
}
