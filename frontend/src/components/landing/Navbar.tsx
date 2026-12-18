import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Logo } from '../ui/Brand'
import { ButtonLink } from '../ui/Button'
import { LumifyBear } from '../ui/LumifyBear'
import { useAuth, homeRouteFor } from '../../context/AuthContext'
import { ScrollProgressBar, useActiveSection } from './motion'
import { DisplayToggles } from '../ui/Toggles'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

export const sectionLinks: { id: string; label: Text }[] = [
  { id: 'why', label: { en: 'Problem', id: 'Masalah' } },
  { id: 'solution', label: { en: 'Solution', id: 'Solusi' } },
  { id: 'framework', label: { en: 'Framework', id: 'Kerangka' } },
  { id: 'features', label: { en: 'Features', id: 'Fitur' } },
  { id: 'safety', label: { en: 'Safety', id: 'Keamanan' } },
  { id: 'support', label: { en: 'FAQ', id: 'FAQ' } },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { user } = useAuth()
  const { t } = useLang()
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  const onAbout = pathname === '/about'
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
          ? 'border-b border-line/70 bg-background/85 shadow-[0_1px_20px_rgba(82,58,40,0.05)] backdrop-blur-xl backdrop-saturate-150 dark:shadow-[0_1px_20px_rgba(0,0,0,0.4)]'
          : 'border-b border-transparent bg-transparent',
      )}
    >
      <nav className="container-lumify flex h-[72px] items-center justify-between gap-3" aria-label={t('Main', 'Utama')}>
        <Logo wordmarkClassName="max-[359px]:hidden" />

        <ul className="hidden items-center gap-1 rounded-full border border-line/70 bg-surface/70 p-1 shadow-card backdrop-blur lg:flex">
          <li>
            <Link
              to="/about"
              aria-current={onAbout ? 'page' : undefined}
              className={cn(
                'relative block rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-300 ease-lumify xl:px-4',
                onAbout ? 'bg-brown-dark text-cream shadow-soft' : 'text-ink-secondary hover:bg-cream hover:text-brown-dark',
              )}
            >
              {t('About', 'Tentang')}
            </Link>
          </li>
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
                  {t(link.label)}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <DisplayToggles className="hidden md:flex" />
          {user ? (
            <ButtonLink to={homeRouteFor(user.role)} size="sm" className="group">
              {t('Open Lumify', 'Buka Lumify')}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </ButtonLink>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                {t('Log in', 'Masuk')}
              </ButtonLink>
              <ButtonLink to="/signup" size="sm" className="group">
                {t('Get started', 'Mulai')}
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
            aria-label={menuOpen ? t('Close menu', 'Tutup menu') : t('Open menu', 'Buka menu')}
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
          <div className="container-lumify flex items-center justify-between pt-5 md:hidden">
            <span className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Display', 'Tampilan')}</span>
            <DisplayToggles />
          </div>
          <ul className="container-lumify space-y-1 py-6">
            <li className="animate-fade-up">
              <Link
                to="/about"
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'flex items-center justify-between rounded-2xl px-4 py-3.5 font-serif text-[26px] text-brown-dark transition hover:bg-cream',
                  onAbout && 'bg-cream',
                )}
              >
                {t('About Lumify', 'Tentang Lumify')}
                <ArrowRight className="h-5 w-5 text-apricot" aria-hidden="true" />
              </Link>
            </li>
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
                  {t(link.label)}
                  <ArrowRight className="h-5 w-5 text-apricot" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {!user ? (
            <div className="container-lumify flex flex-col gap-3 pb-10">
              <ButtonLink to="/signup" size="lg" fullWidth>
                {t('Get started', 'Mulai')}
              </ButtonLink>
              <ButtonLink to="/login" variant="secondary" size="lg" fullWidth>
                {t('Log in', 'Masuk')}
              </ButtonLink>
            </div>
          ) : null}
        </div>
      ) : null}

      <ScrollProgressBar />
    </header>
  )
}

const footerGroups: { title: Text; links: { href: string; label: Text }[] }[] = [
  {
    title: { en: 'Lumify', id: 'Lumify' },
    links: [
      { href: '/about', label: { en: 'About Lumify', id: 'Tentang Lumify' } },
      { href: '#why', label: { en: 'The problem', id: 'Masalahnya' } },
      { href: '#solution', label: { en: 'Problem → Solution', id: 'Masalah → Solusi' } },
      { href: '#framework', label: { en: 'Detect · Support · Grow', id: 'Detect · Support · Grow' } },
      { href: '#how-it-works', label: { en: 'How it works', id: 'Cara kerja' } },
    ],
  },
  {
    title: { en: 'Product', id: 'Produk' },
    links: [
      { href: '#ecosystem', label: { en: 'Ecosystem', id: 'Ekosistem' } },
      { href: '#features', label: { en: 'Features', id: 'Fitur' } },
      { href: '#accessibility', label: { en: 'Accessibility', id: 'Aksesibilitas' } },
      { href: '#impact', label: { en: 'Impact & roadmap', id: 'Dampak & peta jalan' } },
    ],
  },
  {
    title: { en: 'Trust', id: 'Kepercayaan' },
    links: [
      { href: '#safety', label: { en: 'Safety & privacy', id: 'Keamanan & privasi' } },
      { href: '#support', label: { en: 'Support & FAQ', id: 'Dukungan & FAQ' } },
    ],
  },
]

export function Footer() {
  const { t } = useLang()
  return (
    <footer className="grain relative border-t border-line bg-gradient-to-b from-cream/70 to-cream/40">
      <div className="container-lumify py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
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
              {t(
                'A digital wellbeing and mental health companion for early support, built with care in Indonesia.',
                'Teman digital wellbeing dan kesehatan mental untuk dukungan sejak dini, dibuat dengan sepenuh hati di Indonesia.',
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerGroups.map((group) => (
              <div key={group.title.en}>
                <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t(group.title)}</p>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        to={link.href.startsWith('/') ? link.href : { pathname: '/', hash: link.href }}
                        className="text-sm text-ink-secondary transition-colors hover:text-brown-dark"
                      >
                        {t(link.label)}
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
            {t(
              'Lumify is an emotional support companion and is not a substitute for professional mental health care. In an emergency in Indonesia, call 112 or SEJIWA 119 ext. 8.',
              'Lumify adalah teman pendukung emosional dan bukan pengganti layanan kesehatan mental profesional. Dalam keadaan darurat di Indonesia, hubungi 112 atau SEJIWA 119 ext. 8.',
            )}
          </p>
          <p className="text-xs text-ink-muted">© {new Date().getFullYear()} Lumify</p>
        </div>
      </div>
    </footer>
  )
}
