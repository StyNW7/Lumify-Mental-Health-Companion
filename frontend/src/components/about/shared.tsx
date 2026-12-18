import { useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { DEMO_PASSWORD, demoAccounts } from '../../lib/demo'
import { startTour } from '../../lib/aboutTour'
import { cn } from '../../lib/cn'
import { scrollToTarget } from '../../lib/smoothScroll'
import { useActiveSection } from '../landing/motion'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

/** The chapters of the story, in order. Their ids are the section anchors. */
export const chapters: { id: string; label: Text }[] = [
  { id: 'facts', label: { en: 'The facts', id: 'Fakta' } },
  { id: 'problem', label: { en: 'The problem', id: 'Masalah' } },
  { id: 'research', label: { en: 'Research', id: 'Riset' } },
  { id: 'joy', label: { en: 'Joy', id: 'Joy' } },
  { id: 'answer', label: { en: 'Lumify', id: 'Lumify' } },
  { id: 'solution', label: { en: 'Solution', id: 'Solusi' } },
  { id: 'impact', label: { en: 'Impact', id: 'Dampak' } },
  { id: 'sdgs', label: { en: 'SDGs', id: 'SDGs' } },
  { id: 'closing', label: { en: 'Closing', id: 'Penutup' } },
]

export function Chapter({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={cn('relative scroll-mt-[72px]', className)}>
      {children}
    </section>
  )
}

/** Big two-tone chapter title in the Lumify serif. */
export function Title({ children, className, tone = 'dark' }: { children: ReactNode; className?: string; tone?: 'dark' | 'light' }) {
  return (
    <h2
      className={cn(
        'font-serif text-[36px] leading-[1.08] tracking-headline sm:text-[48px] lg:text-[56px]',
        tone === 'dark' ? 'text-brown-dark' : 'text-cream',
        className,
      )}
    >
      {children}
    </h2>
  )
}

/** The key words of a title, in the brand apricot. */
export function Glow({ children, tone = 'dark' }: { children: ReactNode; tone?: 'dark' | 'light' }) {
  return <span className={tone === 'dark' ? 'text-apricot-600 dark:text-apricot-500' : 'text-[#EFC08A]'}>{children}</span>
}

/** Fixed chapter rail on wide screens: where you are, and a jump to any chapter. */
export function ChapterRail() {
  const active = useActiveSection(chapters.map((c) => c.id))
  const { t } = useLang()
  return (
    <nav
      aria-label={t('Chapters', 'Bab')}
      className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 min-[1420px]:block 2xl:right-6"
    >
      <ol className="flex flex-col gap-1 rounded-full border border-line bg-surface/85 p-1.5 shadow-soft backdrop-blur-xl">
        {chapters.map((chapter, index) => {
          const isActive = active === chapter.id
          return (
            <li key={chapter.id}>
              <button
                type="button"
                onClick={() => {
                  const node = document.getElementById(chapter.id)
                  if (node) scrollToTarget(node, false)
                }}
                aria-current={isActive ? 'step' : undefined}
                className={cn(
                  'group relative flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold tabular transition-all duration-300 ease-lumify',
                  isActive ? 'bg-apricot text-white shadow-apricot-glow' : 'text-ink-muted hover:bg-cream hover:text-brown-dark',
                )}
              >
                {String(index + 1).padStart(2, '0')}
                <span className="pointer-events-none absolute right-[calc(100%+10px)] whitespace-nowrap rounded-lg bg-brown-dark px-2.5 py-1 text-[11px] font-semibold text-cream opacity-0 shadow-lift transition-all duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t(chapter.label)}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/**
 * Opens a feature from the story. Visitors without an account go in as the
 * demo user (or guardian), so every "Open live" works in one click.
 */
export function useOpenFeature() {
  const { profile, isAuthenticated, signIn, signOut } = useAuth()
  const navigate = useNavigate()
  const { t } = useLang()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  const open = async (path: string, as: 'user' | 'guardian', tourId?: string) => {
    setError('')
    const hasRole = !!profile?.roles.includes(as) && profile.eligibility === 'allowed'
    if (tourId) startTour(tourId)
    if (isAuthenticated && hasRole) {
      navigate(path)
      return
    }
    // A real account with another role keeps its session; the app explains the rest.
    if (isAuthenticated && !profile?.demo) {
      navigate(path)
      return
    }
    const account = demoAccounts.find((a) => a.key === as) ?? demoAccounts[0]
    setBusy(tourId ?? as)
    try {
      if (isAuthenticated) await signOut()
      await signIn(account.email, DEMO_PASSWORD)
      navigate(path)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Could not open the demo. Please try again.', 'Gagal membuka demo. Coba lagi.'))
    } finally {
      setBusy(null)
    }
  }

  return { open, busy, error, signedIn: isAuthenticated, profile }
}
