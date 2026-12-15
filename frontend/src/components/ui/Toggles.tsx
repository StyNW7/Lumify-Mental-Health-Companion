import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useLang } from '../../i18n'
import type { Lang } from '../../i18n'
import { cn } from '../../lib/cn'

type Tone = 'default' | 'onDark'

/** Sun / moon switch between the light and dark themes. */
export function ThemeToggle({ className, tone = 'default' }: { className?: string; tone?: Tone }) {
  const { isDark, toggleTheme } = useTheme()
  const { t } = useLang()
  const label = isDark ? t('Switch to light mode', 'Ganti ke mode terang') : t('Switch to dark mode', 'Ganti ke mode gelap')
  return (
    <button
      type="button"
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
      }}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      className={cn(
        'group relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border transition-all duration-300 ease-lumify hover:-translate-y-px',
        tone === 'onDark'
          ? 'border-cream/20 bg-cream/[0.08] text-cream hover:bg-cream/[0.14]'
          : 'border-line bg-surface text-brown-dark shadow-card hover:border-apricot-300 hover:shadow-soft',
        className,
      )}
    >
      <Sun
        aria-hidden="true"
        className={cn(
          'absolute h-[18px] w-[18px] transition-all duration-500 ease-lumify',
          isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          'absolute h-[17px] w-[17px] text-apricot-700 transition-all duration-500 ease-lumify',
          isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
    </button>
  )
}

const options: { value: Lang; short: string; name: string }[] = [
  { value: 'id', short: 'ID', name: 'Bahasa Indonesia' },
  { value: 'en', short: 'EN', name: 'English' },
]

/** Two-option pill that switches every text between Indonesian and English. */
export function LanguageToggle({ className, tone = 'default' }: { className?: string; tone?: Tone }) {
  const { lang, setLang, t } = useLang()
  return (
    <div
      role="radiogroup"
      aria-label={t('Language', 'Bahasa')}
      className={cn(
        'relative inline-flex h-10 shrink-0 items-center rounded-full border p-1',
        tone === 'onDark' ? 'border-cream/20 bg-cream/[0.08]' : 'border-line bg-surface shadow-card',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1 h-8 w-10 rounded-full transition-transform duration-300 ease-lumify',
          tone === 'onDark' ? 'bg-cream/90' : 'bg-brown-dark',
          lang === 'en' ? 'translate-x-10' : 'translate-x-0',
        )}
      />
      {options.map((option) => {
        const active = lang === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.name}
            title={option.name}
            onClick={() => setLang(option.value)}
            className={cn(
              'relative z-10 h-8 w-10 rounded-full text-xs font-semibold tracking-wide transition-colors duration-300',
              active
                ? tone === 'onDark'
                  ? 'text-brown-900'
                  : 'text-cream'
                : tone === 'onDark'
                  ? 'text-cream/70 hover:text-cream'
                  : 'text-ink-secondary hover:text-brown-dark',
            )}
          >
            {option.short}
          </button>
        )
      })}
    </div>
  )
}

/** Both switches, side by side. */
export function DisplayToggles({ className, tone }: { className?: string; tone?: Tone }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <LanguageToggle tone={tone} />
      <ThemeToggle tone={tone} />
    </div>
  )
}
