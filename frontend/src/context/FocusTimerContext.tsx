import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../api/client'
import { readStorage, writeStorage } from '../lib/storage'
import { currentLang } from '../i18n/core'

export type FocusPhase = 'focus' | 'short' | 'long'
export type Ambient = 'off' | 'brown' | 'rain'

export interface FocusSettings {
  focus: number
  short: number
  long: number
  /** Focus rounds before a long break. */
  rounds: number
  autoStartBreaks: boolean
  autoStartFocus: boolean
  sound: boolean
  ambient: Ambient
}

export const defaultSettings: FocusSettings = {
  focus: 25,
  short: 5,
  long: 15,
  rounds: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  sound: true,
  ambient: 'off',
}

export const presets: { key: string; label: { en: string; id: string }; focus: number; short: number; long: number; rounds: number }[] = [
  { key: 'gentle', label: { en: 'Gentle', id: 'Ringan' }, focus: 15, short: 3, long: 10, rounds: 4 },
  { key: 'classic', label: { en: 'Classic', id: 'Klasik' }, focus: 25, short: 5, long: 15, rounds: 4 },
  { key: 'deep', label: { en: 'Deep work', id: 'Kerja dalam' }, focus: 50, short: 10, long: 20, rounds: 3 },
]

const SETTINGS_KEY = 'lumify.focus.settings'
const TASK_KEY = 'lumify.focus.task'

interface FocusTimer {
  settings: FocusSettings
  updateSettings: (patch: Partial<FocusSettings>) => void
  phase: FocusPhase
  /** Focus rounds completed in the current cycle. */
  round: number
  remaining: number
  total: number
  running: boolean
  /** A session has started (running or paused part-way). */
  active: boolean
  task: string
  setTask: (task: string) => void
  start: () => void
  pause: () => void
  toggle: () => void
  reset: () => void
  skip: () => void
  immersive: boolean
  setImmersive: (value: boolean) => void
  mini: boolean
  setMini: (value: boolean) => void
  /** Bumps whenever a focus round is saved, so pages can refresh their history. */
  savedCount: number
}

const Ctx = createContext<FocusTimer | undefined>(undefined)

export function clock(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** A soft three-note chime, generated in the browser: no audio files needed. */
function chime(rising: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const notes = rising ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = ctx.currentTime + i * 0.22
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.3)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 1.4)
    })
    window.setTimeout(() => void ctx.close(), 2400)
  } catch {
    /* audio unavailable */
  }
}

/** Calm background noise made with Web Audio. Returns a stop function. */
function playAmbient(kind: Exclude<Ambient, 'off'>) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const length = ctx.sampleRate * 4
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      if (kind === 'brown') {
        last = (last + 0.02 * white) / 1.02
        data[i] = last * 3.2
      } else data[i] = white * 0.5
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    gain.gain.value = 0
    let chain: AudioNode = source
    if (kind === 'rain') {
      const high = ctx.createBiquadFilter()
      high.type = 'highpass'
      high.frequency.value = 900
      const low = ctx.createBiquadFilter()
      low.type = 'lowpass'
      low.frequency.value = 6500
      chain.connect(high)
      high.connect(low)
      chain = low
    }
    chain.connect(gain).connect(ctx.destination)
    source.start()
    gain.gain.linearRampToValueAtTime(kind === 'rain' ? 0.12 : 0.35, ctx.currentTime + 1.5)
    return () => {
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4)
      window.setTimeout(() => void ctx.close(), 500)
    }
  } catch {
    return () => undefined
  }
}

export function FocusTimerProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<FocusSettings>(() => ({ ...defaultSettings, ...readStorage<Partial<FocusSettings>>(SETTINGS_KEY, {}) }))
  const [phase, setPhase] = useState<FocusPhase>('focus')
  const [round, setRound] = useState(0)
  const [endAt, setEndAt] = useState<number | null>(null)
  const [paused, setPaused] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [task, setTaskState] = useState(() => readStorage<string>(TASK_KEY, ''))
  const [immersive, setImmersiveState] = useState(false)
  const [mini, setMini] = useState(false)
  const [savedCount, setSavedCount] = useState(0)
  const finishing = useRef(false)

  const total = (phase === 'focus' ? settings.focus : phase === 'short' ? settings.short : settings.long) * 60
  const remaining = paused !== null ? paused : endAt ? Math.max(0, Math.round((endAt - now) / 1000)) : total
  const running = endAt !== null && paused === null
  const active = endAt !== null || paused !== null

  const updateSettings = useCallback((patch: Partial<FocusSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch }
      writeStorage(SETTINGS_KEY, next)
      return next
    })
  }, [])

  const setTask = useCallback((value: string) => {
    setTaskState(value)
    writeStorage(TASK_KEY, value)
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [running])

  // Move to the next phase when the clock reaches zero.
  useEffect(() => {
    if (!running || remaining > 0 || finishing.current) return
    finishing.current = true
    const wasFocus = phase === 'focus'
    if (settings.sound) chime(!wasFocus)
    if (wasFocus) {
      void api('/v1/focus-sessions', { method: 'POST', body: { minutes: settings.focus } })
        .then(() => setSavedCount((n) => n + 1))
        .catch(() => {
          /* The timer keeps working; this round just is not counted. */
        })
      const done = round + 1
      const next: FocusPhase = done % settings.rounds === 0 ? 'long' : 'short'
      setRound(done)
      setPhase(next)
      const seconds = (next === 'long' ? settings.long : settings.short) * 60
      if (settings.autoStartBreaks) {
        setPaused(null)
        setEndAt(Date.now() + seconds * 1000)
      } else {
        setEndAt(null)
        setPaused(seconds)
      }
    } else {
      setPhase('focus')
      if (phase === 'long') setRound(0)
      if (settings.autoStartFocus) {
        setPaused(null)
        setEndAt(Date.now() + settings.focus * 60 * 1000)
      } else {
        setEndAt(null)
        setPaused(null)
      }
    }
    setNow(Date.now())
    window.setTimeout(() => (finishing.current = false), 600)
  }, [running, remaining, phase, round, settings])

  // Countdown in the tab title while a session is on.
  useEffect(() => {
    if (!active) return
    const original = document.title
    const id = currentLang() === 'id'
    const label = phase === 'focus' ? (id ? 'Fokus' : 'Focus') : id ? 'Jeda' : 'Break'
    document.title = `${clock(remaining)} · ${label} · Lumify`
    return () => {
      document.title = original
    }
  }, [remaining, phase, active])

  // Ambient sound only while the clock is running.
  useEffect(() => {
    if (!running || settings.ambient === 'off') return
    return playAmbient(settings.ambient)
  }, [running, settings.ambient])

  const start = useCallback(() => {
    const t = Date.now()
    setNow(t)
    if (paused !== null) {
      setEndAt(t + paused * 1000)
      setPaused(null)
    } else if (endAt === null) setEndAt(t + total * 1000)
  }, [paused, endAt, total])

  const pause = useCallback(() => {
    if (running) setPaused(remaining)
  }, [running, remaining])

  const toggle = useCallback(() => (running ? pause() : start()), [running, pause, start])

  const reset = useCallback(() => {
    setEndAt(null)
    setPaused(null)
    setPhase('focus')
    setRound(0)
    setMini(false)
  }, [])

  const skip = useCallback(() => {
    const t = Date.now()
    setNow(t)
    if (phase === 'focus') {
      const next: FocusPhase = (round + 1) % settings.rounds === 0 ? 'long' : 'short'
      setPhase(next)
      setPaused(null)
      setEndAt(t + (next === 'long' ? settings.long : settings.short) * 60 * 1000)
    } else {
      if (phase === 'long') setRound(0)
      setPhase('focus')
      setPaused(null)
      setEndAt(null)
    }
  }, [phase, round, settings])

  const setImmersive = useCallback((value: boolean) => {
    setImmersiveState(value)
    if (value) {
      setMini(false)
      document.documentElement.requestFullscreen?.().catch(() => undefined)
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined)
    }
  }, [])

  // Leaving browser full screen with Esc also leaves the immersive view.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setImmersiveState(false)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const value = useMemo<FocusTimer>(
    () => ({
      settings,
      updateSettings,
      phase,
      round,
      remaining,
      total,
      running,
      active,
      task,
      setTask,
      start,
      pause,
      toggle,
      reset,
      skip,
      immersive,
      setImmersive,
      mini,
      setMini,
      savedCount,
    }),
    [settings, updateSettings, phase, round, remaining, total, running, active, task, setTask, start, pause, toggle, reset, skip, immersive, setImmersive, mini, savedCount],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useFocusTimer() {
  const value = useContext(Ctx)
  if (!value) throw new Error('useFocusTimer must be used inside FocusTimerProvider')
  return value
}
