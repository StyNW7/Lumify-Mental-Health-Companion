import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Logo } from '../ui/Brand'
import { ButtonLink } from '../ui/Button'
import { LumifyBear } from '../ui/LumifyBear'
import { useAuth, homeRouteFor } from '../../context/AuthContext'
import { ScrollProgressBar, useActiveSection } from './motion'

export const sectionLinks = [
  { id: 'framework', label: 'Framework' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'ecosystem', label: 'Ecosystem' },
  { id: 'features', label: 'Features' },
  { id: 'safety', label: 'Safety' },
  { id: 'support', label: 'FAQ' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { user } = useAuth()
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  const active = useActiveSection(onHome ? sectionLinks.map((s) => s.id) : [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile sheet on navigation and on Escape.
  useEffect(() => setMenuOpen(false), [pathname])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-300 ease-lumify',
        scrolled || menuOpen
          ? 'border-b border-line/70 bg-background/85 shadow-[0_1px_20px_rgba(82,58,40,0.05)] backdrop-blur-xl backdrop-saturate-150'
          : 'border-b border-transparent bg-transparent',
      )}
    >
      <nav className="container-lumify flex h-[72px] items-center justify-between gap-3" aria-label="Main">
        <Logo wordmarkClassName="max-[359px]:hidden" />

        <ul className="hidden items-center gap-1 rounded-full border border-line/70 bg-surface/70 p-1 shadow-card backdrop-blur lg:flex">
          {sectionLinks.map((link) => {
            const isActive = active === link.id
            return (
              <li key={link.id}>
                <Link
                  to={{ pathname: '/', hash: `#${link.id}` }}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn(
                    'relative block rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-300 ease-lumify xl:px-4',
                    isActive
                      ? 'bg-brown-dark text-cream shadow-soft'
                      : 'text-ink-secondary hover:bg-cream hover:text-brown-dark',
                  )}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {user ? (
            <ButtonLink to={homeRouteFor(user.role)} size="sm" className="group">
              Open Lumify
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </ButtonLink>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                Log In
              </ButtonLink>
              <ButtonLink to="/signup" size="sm" className="group">
                Get Started
                <ArrowRight
                  className="hidden h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 sm:block"
                  aria-hidden="true"
                />
              </ButtonLink>
            </>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-brown transition hover:bg-muted lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-[72px] h-[calc(100svh-72px)] animate-fade-in overflow-y-auto border-t border-line/70 bg-background/95 backdrop-blur-xl lg:hidden"
        >
          <ul className="container-lumify space-y-1 py-6">
            {sectionLinks.map((link, index) => (
              <li key={link.id} className="animate-fade-up" style={{ animationDelay: `${index * 40}ms` }}>
                <Link
                  to={{ pathname: '/', hash: `#${link.id}` }}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'flex items-center justify-between rounded-2xl px-4 py-3.5 font-serif text-[26px] text-brown-dark transition hover:bg-cream',
                    active === link.id && 'bg-cream',
                  )}
                >
                  {link.label}
                  <ArrowRight className="h-5 w-5 text-apricot" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {!user ? (
            <div className="container-lumify flex flex-col gap-3 pb-10">
              <ButtonLink to="/signup" size="lg" fullWidth>
                Get Started
              </ButtonLink>
              <ButtonLink to="/login" variant="secondary" size="lg" fullWidth>
                Log In
              </ButtonLink>
            </div>
          ) : null}
        </div>
      ) : null}

      <ScrollProgressBar />
    </header>
  )
}

const footerGroups: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Lumify',
    links: [
      { href: '#why', label: 'Why Lumify' },
      { href: '#framework', label: 'Detect · Support · Grow' },
      { href: '#how-it-works', label: 'How it works' },
      { href: '#ecosystem', label: 'Ecosystem' },
    ],
  },
  {
    title: 'Product',
    links: [
      { href: '#features', label: 'Features' },
      { href: '#accessibility', label: 'Accessibility' },
      { href: '#impact', label: 'Impact & roadmap' },
    ],
  },
  {
    title: 'Trust',
    links: [
      { href: '#safety', label: 'Safety & privacy' },
      { href: '#support', label: 'Support & FAQ' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="grain relative border-t border-line bg-gradient-to-b from-cream/70 to-cream/40">
      <div className="container-lumify py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-[1.2fr_2fr]">
          <div className="max-w-sm">
            <div className="flex items-center gap-4">
              <Logo to="" />
              <LumifyBear pose="walking" className="w-12" />
            </div>
            <p className="mt-4 text-sm font-semibold text-brown">
              <span className="text-brown-600">Detect.</span> <span className="text-apricot-700">Support.</span>{' '}
              <span className="text-sage-deep">Grow.</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              A mental health companion for early intervention, built with care in Indonesia.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{group.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        to={{ pathname: '/', hash: link.href }}
                        className="text-sm text-ink-secondary transition-colors hover:text-brown-dark"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-relaxed text-ink-muted">
            Lumify is an emotional support companion and is not a substitute for professional mental
            health care. In an emergency in Indonesia, call 112 or SEJIWA 119 ext. 8.
          </p>
          <p className="text-xs text-ink-muted">© {new Date().getFullYear()} Lumify</p>
        </div>
      </div>
    </footer>
  )
}
