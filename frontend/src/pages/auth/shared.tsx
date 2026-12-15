import { useState } from 'react'
import type { ReactNode } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { Input } from '../../components/ui/Field'
import { useLang } from '../../i18n'
import { cn } from '../../lib/cn'

/** Card that frames every sign-in form. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="animate-fade-up rounded-3xl border border-line bg-surface p-7 shadow-soft sm:p-8">
      <h1 className="heading-serif text-[30px] leading-tight sm:text-[34px]">{title}</h1>
      {subtitle ? <p className="mt-2 text-[15px] leading-relaxed text-ink-secondary">{subtitle}</p> : null}
      <div className="mt-7">{children}</div>
    </div>
  )
}

export function FormAlert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'success' }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-2xl border px-4 py-3 text-sm leading-relaxed',
        tone === 'error'
          ? 'border-terracotta/30 bg-terracotta-soft text-terracotta-dark'
          : 'border-sage/30 bg-sage-soft text-sage-deep',
      )}
    >
      {children}
    </p>
  )
}

/** Password field with a show/hide switch. */
export function PasswordInput({
  label,
  value,
  onChange,
  autoComplete,
  hint,
  error,
  autoFocus,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  hint?: string
  error?: string
  autoFocus?: boolean
}) {
  const [visible, setVisible] = useState(false)
  const { t } = useLang()
  return (
    <div className="relative">
      <Input
        label={label}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        icon={<LockKeyhole className="h-4 w-4" />}
        className="pr-12"
        maxLength={128}
        required
        hint={hint}
        error={error}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('Hide password', 'Sembunyikan kata sandi') : t('Show password', 'Tampilkan kata sandi')}
        aria-pressed={visible}
        className="absolute right-2 top-[30px] flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-muted hover:text-brown-dark"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  )
}

/** Same rule as the server: 8+ characters with a letter and a number. */
export function passwordProblem(password: string, lang: 'en' | 'id') {
  if (password.length < 8)
    return lang === 'id' ? 'Gunakan minimal 8 karakter.' : 'Use at least 8 characters.'
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password))
    return lang === 'id' ? 'Gunakan minimal satu huruf dan satu angka.' : 'Use at least one letter and one number.'
  return ''
}

/** A gentle four-step strength meter. */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useLang()
  if (!password) return null
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/\p{L}/u.test(password) && /\p{N}/u.test(password)) score++
  if (/[^\p{L}\p{N}]/u.test(password) || /(?=.*\p{Lu})(?=.*\p{Ll})/u.test(password)) score++
  const labels = [
    t('Too short', 'Terlalu pendek'),
    t('Weak', 'Lemah'),
    t('Okay', 'Cukup'),
    t('Good', 'Baik'),
    t('Strong', 'Kuat'),
  ]
  const tones = ['bg-terracotta', 'bg-terracotta', 'bg-amber', 'bg-sage', 'bg-sage-deep']
  return (
    <div className="-mt-2 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', i < score ? tones[score] : 'bg-line')}
          />
        ))}
      </div>
      <span className="w-16 text-right text-xs font-medium text-ink-secondary">{labels[score]}</span>
    </div>
  )
}
