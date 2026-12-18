import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardCheck,
  CornerDownLeft,
  Languages,
  LifeBuoy,
  Moon,
  PenLine,
  Search,
  Smartphone,
  SmilePlus,
  Sun,
  Timer,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { usePresence } from '../../lib/usePresence'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { useTheme } from '../../context/ThemeContext'
import type { Role } from '../../types'
import { groupLabels } from './navConfig'
import type { NavItem } from './navConfig'

interface Command {
  id: string
  label: Text
  hint?: Text
  icon: LucideIcon
  section: 'actions' | 'pages' | 'display'
  /** Extra words people might type, in either language. */
  keywords?: string
  run: () => void
}

/** Words people use for a feature that are not in its label. */
const pageKeywords: Record<string, string> = {
  journal: 'mood suasana hati diary catatan kalender who-5 who5 check-in perasaan garden taman',
  lumify: 'chat ngobrol curhat bicara suara voice ai teman cerita',
  device: 'boneka plush companion iot perangkat haptic peluk',
  focus: 'pomodoro fokus timer belajar kerja produktif layar screen digital sunset tidur',
  toolkit: 'napas breathing grounding tenang cemas panik relaksasi 5-4-3-2-1 body scan',
  motivation: 'motivasi semangat quote kutipan tantangan challenge streak',
  circle: 'keluarga teman orang tua kontak trusted lingkar undang invite',
  sos: 'darurat emergency krisis 112 119 sejiwa bunuh diri bahaya rencana keselamatan safety plan',
  community: 'komunitas forum cerita anonim berbagi',
  moodmap: 'peta map indonesia kota cuaca emosi',
  learn: 'artikel belajar edukasi baca stres tidur kecemasan',
  support: 'psikolog psikiater konselor puskesmas profesional terapi laporan pdf',
  personalization: 'kepribadian suara memori personal',
  privacy: 'privasi data ekspor hapus izin berbagi',
  settings: 'akun profil kata sandi password zona waktu',
  alerts: 'peringatan notifikasi bahaya',
  coach: 'panduan orang tua tips percakapan',
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  nav: NavItem[]
  role: Role
}

export function CommandPalette({ open, onClose, nav, role }: CommandPaletteProps) {
  const { t, lang, toggleLang } = useLang()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const { mounted, closing } = usePresence(open)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  // Start fresh on every opening.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setQuery('')
      setActive(0)
    }
  }

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => navigate(to)
    const actions: Command[] =
      role === 'user'
        ? [
            { id: 'a-checkin', icon: SmilePlus, section: 'actions', label: { en: 'Check in your mood', id: 'Check-in suasana hati' }, hint: { en: 'Two taps, private', id: 'Dua ketukan, privat' }, keywords: 'mood perasaan', run: go('/app/user/journal') },
            { id: 'a-write', icon: PenLine, section: 'actions', label: { en: 'Write a journal entry', id: 'Tulis jurnal' }, hint: { en: 'Only you can read it', id: 'Hanya kamu yang bisa membaca' }, keywords: 'diary catatan refleksi', run: go('/app/user/journal?write=1') },
            { id: 'a-who5', icon: ClipboardCheck, section: 'actions', label: { en: 'Take the WHO-5 wellbeing check', id: 'Cek kesejahteraan WHO-5' }, hint: { en: 'Five questions, about a minute', id: 'Lima pertanyaan, sekitar satu menit' }, keywords: 'who5 skor wellbeing', run: go('/app/user/journal?check=who5') },
            { id: 'a-digital', icon: Smartphone, section: 'actions', label: { en: 'Check your digital balance', id: 'Cek keseimbangan digital' }, hint: { en: 'How your screen habits affect you', id: 'Dampak kebiasaan layarmu' }, keywords: 'layar screen hp ponsel', run: go('/app/user/journal?check=digital_balance') },
            { id: 'a-focus', icon: Timer, section: 'actions', label: { en: 'Start a focus block', id: 'Mulai blok fokus' }, hint: { en: 'Pomodoro with real breaks', id: 'Pomodoro dengan jeda sungguhan' }, keywords: 'pomodoro belajar', run: go('/app/user/focus') },
            { id: 'a-breathe', icon: Wind, section: 'actions', label: { en: 'Breathe with me (1 min)', id: 'Bernapas bersamaku (1 mnt)' }, hint: { en: 'In 4, hold 4, out 6', id: 'Tarik 4, tahan 4, hembuskan 6' }, keywords: 'napas tenang cemas panik', run: go('/app/user/toolkit/breathe') },
            { id: 'a-sos', icon: LifeBuoy, section: 'actions', label: { en: 'I need help now', id: 'Aku butuh bantuan sekarang' }, hint: { en: 'Hotlines and your safety plan', id: 'Hotline dan rencana keselamatanmu' }, keywords: 'sos darurat krisis 112 119', run: go('/app/user/sos') },
          ]
        : []
    const pages: Command[] = nav.map((item) => {
      const key = item.to.split('/').pop() ?? ''
      return {
        id: `p-${item.to}`,
        icon: item.icon,
        section: 'pages' as const,
        label: item.label,
        hint: item.group ? groupLabels[item.group] : undefined,
        keywords: pageKeywords[key],
        run: go(item.to),
      }
    })
    const display: Command[] = [
      {
        id: 'd-theme',
        icon: theme === 'dark' ? Sun : Moon,
        section: 'display',
        label: theme === 'dark' ? { en: 'Switch to light mode', id: 'Ganti ke mode terang' } : { en: 'Switch to dark mode', id: 'Ganti ke mode gelap' },
        keywords: 'tema theme gelap terang dark light malam',
        run: () => toggleTheme(),
      },
      {
        id: 'd-lang',
        icon: Languages,
        section: 'display',
        label: lang === 'en' ? { en: 'Bahasa Indonesia', id: 'Bahasa Indonesia' } : { en: 'Switch to English', id: 'Ganti ke English' },
        keywords: 'bahasa language english indonesia',
        run: () => toggleLang(),
      },
    ]
    return [...actions, ...pages, ...display]
  }, [role, nav, navigate, theme, toggleTheme, lang, toggleLang])

  const results = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean)
    if (!words.length) return commands
    return commands.filter((command) => {
      const haystack = normalize(
        [command.label.en, command.label.id, command.hint?.en, command.hint?.id, command.keywords].filter(Boolean).join(' '),
      )
      return words.every((word) => haystack.includes(word))
    })
  }, [commands, query])

  // Reset on every opening, remember what had focus, and lock the page behind.
  useEffect(() => {
    if (!open) return
    returnFocus.current = document.activeElement as HTMLElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const id = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => {
      window.clearTimeout(id)
      document.body.style.overflow = overflow
      returnFocus.current?.focus?.()
    }
  }, [open])

  // Keep the highlighted row in view while moving with the keyboard.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const runAt = (index: number) => {
    const command = results[index]
    if (!command) return
    onClose()
    command.run()
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      runAt(active)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    } else if (event.key === 'Tab') {
      // The palette is one control: keep focus in the field.
      event.preventDefault()
    }
  }

  if (!mounted) return null

  const sectionTitle: Record<Command['section'], Text> = {
    actions: { en: 'Quick actions', id: 'Aksi cepat' },
    pages: { en: 'Pages', id: 'Halaman' },
    display: { en: 'Display', id: 'Tampilan' },
  }

  const activeId = results[active] ? `cmd-${results[active].id}` : undefined

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-3 pt-[12vh] sm:px-6" onKeyDown={onKeyDown}>
      <div
        className={cn(
          'absolute inset-0 bg-brown-dark/30 backdrop-blur-[3px] dark:bg-black/60',
          closing ? 'animate-fade-out' : 'animate-fade-in',
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Search Lumify', 'Cari di Lumify')}
        className={cn(
          'relative flex max-h-[min(560px,76vh)] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-float',
          closing ? 'animate-scale-out' : 'animate-scale-in',
        )}
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search className="h-[18px] w-[18px] shrink-0 text-brown-soft" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            placeholder={t('Search a feature or type a feeling…', 'Cari fitur atau ketik perasaanmu…')}
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-brown-dark caret-apricot outline-none placeholder:text-ink-muted"
          />
          <kbd className="hidden rounded-lg border border-line bg-cream px-2 py-1 font-sans text-[11px] font-semibold text-ink-secondary sm:block">
            Esc
          </kbd>
        </div>

        <ul ref={listRef} id="command-results" role="listbox" className="flex-1 overflow-y-auto overscroll-contain p-2">
          {results.length === 0 ? (
            <li className="px-4 py-10 text-center">
              <p className="text-sm font-semibold text-brown-dark">{t('Nothing matches that yet.', 'Belum ada yang cocok.')}</p>
              <p className="mt-1 text-xs text-ink-muted">
                {t('Try “breathe”, “sleep” or “journal”.', 'Coba “napas”, “tidur”, atau “jurnal”.')}
              </p>
            </li>
          ) : (
            results.map((command, index) => {
              const showTitle = command.section !== results[index - 1]?.section
              const selected = index === active
              return (
                <li key={command.id} role="presentation">
                  {showTitle ? (
                    <p className="px-3 pb-1.5 pt-3 text-[11px] font-semibold text-ink-muted first:pt-1" role="presentation">
                      {t(sectionTitle[command.section])}
                    </p>
                  ) : null}
                  <div
                    id={`cmd-${command.id}`}
                    role="option"
                    aria-selected={selected}
                    data-index={index}
                    onMouseMove={() => setActive(index)}
                    onClick={() => runAt(index)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150',
                      selected ? 'bg-apricot-50 text-brown-dark' : 'text-ink-secondary',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-150',
                        selected ? 'bg-apricot text-white' : 'bg-cream text-brown',
                        command.id === 'a-sos' && !selected && 'bg-terracotta-soft text-terracotta-dark',
                      )}
                    >
                      <command.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-brown-dark">{t(command.label)}</span>
                      {command.hint ? <span className="block truncate text-xs text-ink-muted">{t(command.hint)}</span> : null}
                    </span>
                    <CornerDownLeft
                      className={cn('h-4 w-4 shrink-0 text-apricot-700 transition-opacity', selected ? 'opacity-100' : 'opacity-0')}
                      aria-hidden="true"
                    />
                  </div>
                </li>
              )
            })
          )}
        </ul>

        <div className="hidden items-center gap-4 border-t border-line bg-cream-tint/60 px-5 py-2.5 text-[11px] text-ink-muted sm:flex">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans font-semibold">↑</kbd>
            <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans font-semibold">↓</kbd>
            {t('move', 'pilih')}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans font-semibold">Enter</kbd>
            {t('open', 'buka')}
          </span>
          <span className="ml-auto">{t('Ctrl K opens this anywhere', 'Ctrl K membuka ini dari mana saja')}</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** The header control that opens the palette. */
export function CommandTrigger({ onClick }: { onClick: () => void }) {
  const { t } = useLang()
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('Search Lumify', 'Cari di Lumify')}
      aria-keyshortcuts="Control+K Meta+K"
      className="group flex h-10 items-center gap-2.5 rounded-2xl border border-line bg-surface px-2.5 text-sm text-ink-muted transition-all duration-200 ease-lumify hover:border-apricot-300 hover:text-brown-dark hover:shadow-soft lg:w-56 lg:px-3.5"
    >
      <Search className="h-4 w-4 shrink-0 text-brown-soft transition-colors group-hover:text-apricot-700" aria-hidden="true" />
      <span className="hidden flex-1 text-left lg:block">{t('Search features…', 'Cari fitur…')}</span>
      <kbd className="hidden rounded-md border border-line bg-cream px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-secondary lg:block">
        {isMac ? '⌘K' : 'Ctrl K'}
      </kbd>
    </button>
  )
}
