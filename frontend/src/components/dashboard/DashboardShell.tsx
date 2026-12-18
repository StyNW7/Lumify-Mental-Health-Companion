import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  ChevronRight,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import { cn } from '../../lib/cn'
import { prefersReducedMotion } from '../../lib/smoothScroll'
import { usePresence } from '../../lib/usePresence'
import { breakpoints, useMediaQuery } from '../../lib/useMediaQuery'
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
import { CommandPalette, CommandTrigger } from './CommandPalette'
import { AboutTourBar } from '../about/AboutTourBar'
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
  // Phones navigate with the bottom bar and its "More" page. From tablet width
  // up the sidebar takes over, so there is never a second, duplicate menu.
  const isDesktop = useMediaQuery(breakpoints.lg)
  // Read the saved width before the first paint, so the sidebar does not
  // visibly collapse on every page load.
  const [collapsed, setCollapsed] = useState(() => readStorage<boolean>(COLLAPSE_KEY, false))
  // Tablets keep the slim icon rail; expanding it lays the full list over the page.
  const [tabletOpen, setTabletOpen] = useState(false)
  const tabletOverlay = usePresence(tabletOpen && !isDesktop)
  const rail = isDesktop ? collapsed : !tabletOpen
  const mainRef = useRef<HTMLElement>(null)
  const navListRef = useRef<HTMLUListElement>(null)
  const [indicator, setIndicator] = useState<{ top: number; height: number; ready: boolean } | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const toggleCollapsed = useCallback(() => {
    if (!window.matchMedia(breakpoints.lg).matches) {
      setTabletOpen((open) => !open)
      return
    }
    setCollapsed((current) => {
      writeStorage(COLLAPSE_KEY, !current)
      return !current
    })
  }, [])

  // Close the tablet overlay with Escape, like any other layer.
  useEffect(() => {
    if (!tabletOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTabletOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tabletOpen])

  // Keyboard shortcut, matching the convention most dashboards use.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        toggleCollapsed()
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      // "/" opens search too, unless the person is typing somewhere.
      const target = event.target as HTMLElement | null
      const typing = target?.closest('input, textarea, select, [contenteditable="true"]')
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleCollapsed])

  useEffect(() => {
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

  // One highlight glides between items instead of each item lighting up on its own.
  useLayoutEffect(() => {
    const list = navListRef.current
    if (!list) return
    const place = () => {
      const active = list.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!active) {
        setIndicator(null)
        return
      }
      setIndicator((prev) => ({
        top: active.offsetTop,
        height: active.offsetHeight,
        // Animate only once the pill has a first position, so it never flies in from the top.
        ready: prev !== null,
      }))
    }
    place()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    observer?.observe(list)
    return () => observer?.disconnect()
  }, [location.pathname, rail])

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

  /** `railMode` renders the icon-only sidebar. */
  const sidebarContent = (railMode: boolean) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-[72px] shrink-0 items-center',
          railMode ? 'justify-center px-2' : 'justify-between px-5',
        )}
      >
        <Logo showWordmark={!railMode} />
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
        <ul ref={navListRef} className="relative space-y-1">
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
                onClick={() => setTabletOpen(false)}
                aria-label={railMode ? t(item.label) : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative z-[1] flex items-center rounded-2xl text-sm font-medium transition-all duration-200 ease-lumify',
                    railMode
                      ? 'h-11 w-full justify-center'
                      : 'gap-3 px-3.5 py-2.5',
                    isActive
                      ? 'text-brown-dark'
                      : 'text-ink-secondary hover:bg-cream/70 hover:text-brown-dark',
                  )
                }
              >
                {({ isActive }) => (
                  <>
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
                      <span className="pointer-events-none fixed left-[88px] z-50 -translate-x-1 whitespace-nowrap rounded-xl bg-brown-dark px-3 py-2 text-xs font-medium text-cream opacity-0 shadow-lift transition-all duration-200 ease-lumify group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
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
          {indicator ? (
            <li
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-x-0 z-0 !mt-0 rounded-2xl bg-gradient-to-r from-apricot-100 to-apricot-50 shadow-[inset_0_0_0_1px_rgba(212,149,77,0.22)]',
                indicator.ready && 'transition-[top,height] duration-500 ease-lumify motion-reduce:transition-none',
              )}
              style={{ top: indicator.top, height: indicator.height }}
            />
          ) : null}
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

      {/* Tablet: dim the page while the full sidebar is laid over it */}
      {tabletOverlay.mounted ? (
        <div
          className={cn(
            'fixed inset-0 z-[39] hidden bg-brown-dark/30 backdrop-blur-[2px] dark:bg-black/55 md:block lg:hidden',
            tabletOverlay.closing ? 'pointer-events-none animate-fade-out' : 'animate-fade-in',
          )}
          onClick={() => setTabletOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar: tablets and up. Phones use the bottom bar instead. */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-gradient-to-b from-surface to-cream-tint/40 transition-[width,box-shadow] duration-300 ease-lumify md:block',
          rail ? 'w-[76px]' : 'w-[272px]',
          !isDesktop && !rail && 'bg-surface shadow-float',
        )}
      >
        {sidebarContent(rail)}

        {/* Collapse handle sits on the sidebar edge */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!rail}
          aria-controls="dashboard-main"
          aria-label={rail ? t('Expand sidebar', 'Lebarkan sidebar') : t('Collapse sidebar', 'Ciutkan sidebar')}
          title={`${rail ? t('Expand sidebar', 'Lebarkan sidebar') : t('Collapse sidebar', 'Ciutkan sidebar')} (Ctrl+B)`}
          className="absolute -right-3.5 top-[84px] flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-brown-soft shadow-soft transition-all duration-200 ease-lumify hover:scale-110 hover:border-apricot-300 hover:text-apricot hover:shadow-lift active:scale-95"
        >
          {rail ? (
            <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </aside>

      <div
        className={cn(
          'transition-[padding] duration-300 ease-[cubic-bezier(.22,1,.36,1)]',
          'md:pl-[76px]',
          !collapsed && 'lg:pl-[272px]',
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
            <div className="flex min-w-0 items-center gap-2">
              {/* Phones have no sidebar, so the brand mark anchors the header. */}
              <Logo showWordmark={false} to={`/app/${role}`} className="-ml-2 px-1 md:hidden" />
              <div className="min-w-0">
                <p className="hidden text-xs text-ink-muted sm:flex sm:items-center sm:gap-1">
                  Lumify
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  {roleLabel}
                </p>
                <p className="truncate text-[15px] font-semibold text-brown-dark">
                  {current ? t(current.label) : location.pathname.endsWith('/more') ? t('More', 'Lainnya') : t('Overview', 'Ringkasan')}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <CommandTrigger onClick={() => setPaletteOpen(true)} />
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
            'mx-auto w-full px-4 pb-28 pt-7 transition-[max-width] duration-300 ease-[cubic-bezier(.22,1,.36,1)] sm:px-6 md:pb-14 lg:px-8',
            collapsed ? 'max-w-[1560px]' : 'max-w-[1400px]',
          )}
        >
          {role === 'user' ? <AboutTourBar /> : null}
          <DemoBanner />
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation: floating glass bar, Lumify raised in the centre */}
      <nav
        aria-label={t('Primary', 'Utama')}
        className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 rounded-[28px] border border-white/60 bg-surface/55 shadow-[0_10px_40px_rgba(82,58,40,0.16),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-surface/60 md:hidden"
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
            <NavLink
              to={`/app/${role}/more`}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[64px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors duration-200',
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
                    <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {t('More', 'Lainnya')}
                </>
              )}
            </NavLink>
          </li>
        </ul>
      </nav>

      {logoutError && (
        <div
          role="alert"
          className="fixed bottom-24 left-4 right-4 z-50 rounded-xl bg-surface p-4 text-terracotta-dark shadow-lift md:bottom-6 md:left-auto md:max-w-sm"
        >
          {logoutError}
        </div>
      )}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} nav={nav} role={role} />
      <NotificationCenter
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        audience={role}
      />
    </div>
  )
}
