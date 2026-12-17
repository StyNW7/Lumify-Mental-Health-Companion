import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  ChevronRight,
  LogOut,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { cn } from '../../lib/cn'
import { prefersReducedMotion } from '../../lib/smoothScroll'
import { usePresence } from '../../lib/usePresence'
import { readStorage, writeStorage } from '../../lib/storage'
import { Logo } from '../ui/Brand'
import { Avatar } from '../ui/Badge'
import { Dropdown, DropdownItem } from '../ui/Controls'
import { useAuth } from '../../context/AuthContext'
import { NotificationBell, NotificationCenter } from './NotificationCenter'
import { groupLabels } from './navConfig'
import type { NavItem } from './navConfig'
import type { Role } from '../../types'
import { DisplayToggles } from '../ui/Toggles'
import { DemoBanner } from './DemoBanner'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

const COLLAPSE_KEY = 'lumify.sidebar.collapsed'

interface DashboardShellProps {
  nav: NavItem[]
  mobileNav: NavItem[]
  role: Role
  roleLabel: Text
  footerNote: Text
}

export function DashboardShell({
  nav,
  mobileNav,
  role,
  roleLabel: roleText,
  footerNote: footerText,
}: DashboardShellProps) {
  const { user, signOut } = useAuth()
  const { t } = useLang()
  const roleLabel = t(roleText)
  const footerNote = t(footerText)
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // Read the saved width before the first paint, so the sidebar does not
  // visibly collapse on every page load.
  const [collapsed, setCollapsed] = useState(() => readStorage<boolean>(COLLAPSE_KEY, false))
  const mainRef = useRef<HTMLElement>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const drawer = usePresence(sidebarOpen)
  const moreSheet = usePresence(moreOpen)

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      writeStorage(COLLAPSE_KEY, !current)
      return !current
    })
  }, [])

  // Keyboard shortcut, matching the convention most dashboards use.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        toggleCollapsed()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleCollapsed])

  useEffect(() => {
    setSidebarOpen(false)
    setMoreOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
    // New page content settles in gently instead of swapping abruptly.
    if (!prefersReducedMotion()) {
      mainRef.current?.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    }
  }, [location.pathname])

  const current = nav.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
  )

  async function handleSignOut() {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (e) {
      setLogoutError(
        e instanceof Error ? e.message : t('Sign-out failed. Please try again.', 'Gagal keluar. Coba lagi.'),
      )
    }
  }

  /** `railMode` renders the icon-only sidebar; the drawer always shows labels. */
  const sidebarContent = (railMode: boolean, onDismiss?: () => void) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-[72px] shrink-0 items-center',
          railMode ? 'justify-center px-2' : 'justify-between px-5',
        )}
      >
        <Logo showWordmark={!railMode} />
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl p-2 text-ink-muted transition hover:bg-muted lg:hidden"
            aria-label={t('Close navigation', 'Tutup navigasi')}
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {!railMode ? (
        <div className="px-5 pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {roleLabel}
          </p>
        </div>
      ) : (
        <div className="mx-auto mb-3 h-px w-8 bg-line" aria-hidden="true" />
      )}

      <nav
        aria-label={t('Dashboard', 'Dasbor')}
        className={cn(
          'flex-1 overflow-y-auto overflow-x-hidden pb-4',
          railMode ? 'px-2' : 'px-3',
        )}
      >
        <ul className="space-y-1">
          {nav.map((item, index) => (
            <li key={item.to}>
              {item.group && item.group !== nav[index - 1]?.group ? (
                railMode ? (
                  <span className="mx-auto my-2 block h-px w-6 bg-line" aria-hidden="true" />
                ) : (
                  <p className="mb-1.5 mt-4 flex items-center gap-2 px-3.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        item.group === 'Detect'
                          ? 'bg-brown-400'
                          : item.group === 'Support'
                            ? 'bg-apricot'
                            : item.group === 'Grow'
                              ? 'bg-sage'
                              : 'bg-ink-faint',
                      )}
                      aria-hidden="true"
                    />
                    {t(groupLabels[item.group])}
                  </p>
                )
              ) : null}
              <NavLink
                to={item.to}
                end={item.end}
                title={railMode ? t(item.label) : undefined}
                aria-label={railMode ? t(item.label) : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center rounded-2xl text-sm font-medium transition-all duration-200 ease-lumify',
                    railMode
                      ? 'h-11 w-full justify-center'
                      : 'gap-3 px-3.5 py-2.5',
                    isActive
                      ? 'bg-gradient-to-r from-apricot-100 to-apricot-50 text-brown-dark shadow-[inset_0_0_0_1px_rgba(212,149,77,0.22)]'
                      : 'text-ink-secondary hover:bg-cream/70 hover:text-brown-dark',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Indicator rail: vertical bar when expanded, dot when collapsed */}
                    <span
                      className={cn(
                        'absolute rounded-full bg-gradient-to-b from-apricot-400 to-apricot transition-all duration-300 ease-lumify',
                        railMode
                          ? 'bottom-1 left-1/2 h-1 -translate-x-1/2'
                          : 'left-0 top-1/2 w-1 -translate-y-1/2',
                        isActive
                          ? railMode
                            ? 'w-4 opacity-100'
                            : 'h-5 opacity-100'
                          : railMode
                            ? 'w-0 opacity-0'
                            : 'h-0 opacity-0',
                      )}
                      aria-hidden="true"
                    />
                    <item.icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-colors duration-200',
                        isActive
                          ? 'text-apricot-700'
                          : 'text-brown-soft group-hover:text-brown',
                      )}
                      aria-hidden="true"
                    />
                    {railMode ? (
                      <span className="pointer-events-none absolute left-[calc(100%+12px)] z-50 hidden -translate-x-1 whitespace-nowrap rounded-xl bg-brown-dark px-3 py-2 text-xs font-medium text-cream opacity-0 shadow-lift transition-all duration-200 ease-lumify group-hover:block group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:block group-focus-visible:translate-x-0 group-focus-visible:opacity-100 lg:block">
                        {t(item.label)}
                      </span>
                    ) : (
                      <span className="truncate">{t(item.label)}</span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div
        className={cn(
          'shrink-0 border-t border-line',
          railMode ? 'p-2' : 'p-4',
        )}
      >
        {railMode ? (
          <div className="flex justify-center py-2" title={footerNote}>
            <ShieldCheck
              className="h-4 w-4 text-sage"
              aria-label={footerNote}
            />
          </div>
        ) : (
          <div className="rounded-2xl bg-cream/70 p-4">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-brown">
              <ShieldCheck
                className="mt-px h-3.5 w-3.5 shrink-0 text-sage"
                aria-hidden="true"
              />
              {footerNote}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-brown focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-cream"
      >
        {t('Skip to content', 'Langsung ke konten')}
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-gradient-to-b from-surface to-cream-tint/40 transition-[width] duration-300 ease-lumify lg:block',
          collapsed ? 'w-[76px]' : 'w-[272px]',
        )}
      >
        {sidebarContent(collapsed)}

        {/* Collapse handle sits on the sidebar edge */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
          aria-controls="dashboard-main"
          aria-label={collapsed ? t('Expand sidebar', 'Lebarkan sidebar') : t('Collapse sidebar', 'Ciutkan sidebar')}
          title={`${collapsed ? t('Expand sidebar', 'Lebarkan sidebar') : t('Collapse sidebar', 'Ciutkan sidebar')} (Ctrl+B)`}
          className="absolute -right-3.5 top-[84px] flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-brown-soft shadow-soft transition-all duration-200 ease-lumify hover:scale-110 hover:border-apricot-300 hover:text-apricot hover:shadow-lift active:scale-95"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </aside>

      {/* Mobile / tablet drawer */}
      {drawer.mounted ? (
        <div className={cn('fixed inset-0 z-[60] lg:hidden', drawer.closing && 'pointer-events-none')}>
          <div
            className={cn(
              'absolute inset-0 bg-brown-dark/35 dark:bg-black/60',
              drawer.closing ? 'animate-fade-out' : 'animate-fade-in',
            )}
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            className={cn(
              'absolute inset-y-0 left-0 w-[280px] bg-surface shadow-lift',
              drawer.closing ? 'animate-slide-out-left' : 'animate-slide-in-left',
            )}
          >
            {sidebarContent(false, () => setSidebarOpen(false))}
          </aside>
        </div>
      ) : null}

      <div
        className={cn(
          'transition-[padding] duration-300 ease-[cubic-bezier(.22,1,.36,1)]',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[272px]',
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-line/80 bg-background/75 shadow-[0_1px_16px_rgba(82,58,40,0.04)] dark:shadow-[0_1px_16px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150">
          <div
            className={cn(
              'mx-auto flex h-[72px] w-full items-center justify-between gap-4 px-4 transition-[max-width] duration-300 sm:px-6 lg:px-8',
              collapsed ? 'max-w-[1560px]' : 'max-w-[1400px]',
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-brown transition hover:bg-cream lg:hidden"
                aria-label={t('Open navigation', 'Buka navigasi')}
              >
                <Menu className="h-[18px] w-[18px]" />
              </button>

              <div className="min-w-0">
                <p className="hidden text-xs text-ink-muted sm:flex sm:items-center sm:gap-1">
                  Lumify
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  {roleLabel}
                </p>
                <p className="truncate text-[15px] font-semibold text-brown-dark">
                  {current ? t(current.label) : t('Overview', 'Ringkasan')}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <DisplayToggles className="hidden md:flex" />
              <NotificationBell
                audience={role}
                onClick={() => setNotificationsOpen(true)}
              />
              <Dropdown
                label={t('Account menu', 'Menu akun')}
                trigger={
                  <span className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface py-1.5 pl-1.5 pr-3 transition hover:bg-cream">
                    <Avatar initials={user?.avatarInitials ?? 'S'} size="sm" />
                    <span className="hidden text-sm font-medium text-brown-dark sm:block">
                      {user?.preferredName ?? t('Account', 'Akun')}
                    </span>
                  </span>
                }
              >
                <div className="border-b border-line px-3 py-2.5">
                  <p className="text-sm font-semibold text-brown-dark">
                    {user?.name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {user?.email}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5 md:hidden">
                  <DisplayToggles />
                </div>
                <div className="pt-1.5">
                  <DropdownItem
                    onClick={() =>
                      navigate(
                        role === 'guardian'
                          ? '/app/guardian/settings'
                          : '/app/user/settings',
                      )
                    }
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    {t('Settings', 'Pengaturan')}
                  </DropdownItem>
                  <DropdownItem tone="danger" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {t('Sign out', 'Keluar')}
                  </DropdownItem>
                </div>
              </Dropdown>
            </div>
          </div>
        </header>

        <main
          ref={mainRef}
          id="dashboard-main"
          className={cn(
            'mx-auto w-full px-4 pb-28 pt-7 transition-[max-width] duration-300 ease-[cubic-bezier(.22,1,.36,1)] sm:px-6 lg:px-8 lg:pb-14',
            collapsed ? 'max-w-[1560px]' : 'max-w-[1400px]',
          )}
        >
          <DemoBanner />
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation: floating glass bar, Lumify raised in the centre */}
      <nav
        aria-label={t('Primary', 'Utama')}
        className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 rounded-[28px] border border-white/60 bg-surface/55 shadow-[0_10px_40px_rgba(82,58,40,0.16),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-surface/60 lg:hidden"
      >
        <ul className="flex items-stretch px-1.5">
          {mobileNav.map((item) =>
            item.featured ? (
              <li key={item.to} className="flex-1">
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex min-h-[64px] flex-col items-center justify-end gap-1 pb-2 text-[11px] font-semibold transition-colors duration-200',
                      isActive ? 'text-apricot-700' : 'text-brown',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'absolute -top-7 left-1/2 flex h-[62px] w-[62px] -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-apricot-300 via-apricot to-apricot-700 p-[3px] shadow-[0_8px_24px_rgba(212,149,77,0.45)] ring-4 ring-surface/90 transition-transform duration-300 ease-lumify group-active:scale-95',
                          isActive && 'scale-105',
                        )}
                        aria-hidden="true"
                      >
                        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-cream">
                          <img src="/images/brand/lumify-bear.webp" alt="" className="h-[46px] w-[46px] object-contain" draggable={false} />
                        </span>
                      </span>
                      <span className="truncate">{t(item.label)}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ) : (
              <li key={item.to} className="flex-1">
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors duration-200',
                      isActive ? 'font-semibold text-apricot-700' : 'text-ink-muted',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-300',
                          isActive ? 'bg-apricot/15' : 'bg-transparent',
                        )}
                      >
                        <item.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="truncate">{t(item.label)}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ),
          )}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="flex min-h-[64px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium text-ink-muted"
            >
              <span className="flex h-8 w-12 items-center justify-center">
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              </span>
              {t('More', 'Lainnya')}
            </button>
          </li>
        </ul>
      </nav>

      {/* "More" bottom sheet */}
      {moreSheet.mounted ? (
        <div className={cn('fixed inset-0 z-[70] lg:hidden', moreSheet.closing && 'pointer-events-none')}>
          <div
            className={cn(
              'absolute inset-0 bg-brown-dark/35 dark:bg-black/60',
              moreSheet.closing ? 'animate-fade-out' : 'animate-fade-in',
            )}
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('More destinations', 'Menu lainnya')}
            className={cn(
              'absolute inset-x-0 bottom-0 max-h-[76vh] overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-lift',
              moreSheet.closing ? 'animate-slide-down' : 'animate-slide-up',
            )}
          >
            <div
              className="mx-auto mb-4 h-1 w-10 rounded-full bg-line"
              aria-hidden="true"
            />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-brown-dark">
                {t('All destinations', 'Semua menu')}
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-xl p-2 text-ink-muted"
                aria-label={t('Close', 'Tutup')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2.5">
              {nav.map((item) => {
                const here = current?.to === item.to
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={here ? 'page' : undefined}
                      className={cn(
                        'group flex h-full flex-col gap-2 rounded-2xl border p-4 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-apricot/40',
                        here
                          ? 'border-apricot-400 bg-gradient-to-br from-apricot-300 via-apricot to-apricot-700 text-white shadow-soft'
                          : 'border-line bg-cream/40 text-brown-dark hover:border-apricot-400 hover:bg-gradient-to-br hover:from-apricot-300 hover:via-apricot hover:to-apricot-700 hover:text-white hover:shadow-soft active:from-apricot-400 active:via-apricot-600 active:to-apricot-800',
                      )}
                    >
                      <item.icon
                        className={cn(
                          'h-5 w-5 transition-colors duration-200',
                          here ? 'text-white' : 'text-brown-soft group-hover:text-white',
                        )}
                        aria-hidden="true"
                      />
                      {t(item.label)}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      ) : null}

      {logoutError && (
        <div
          role="alert"
          className="fixed bottom-20 left-4 right-4 z-50 rounded-xl bg-surface p-4 text-terracotta-dark"
        >
          {logoutError}
        </div>
      )}
      <NotificationCenter
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        audience={role}
      />
    </div>
  )
}
