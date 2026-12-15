import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, HandHeart, Mail, Sparkles, Sprout } from 'lucide-react'
import { AuthLayout } from '../../layouts/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import { DEMO_PASSWORD, demoAccounts } from '../../lib/demo'
import type { DemoAccount } from '../../lib/demo'
import { AuthCard, FormAlert, PasswordInput } from './shared'

export default function Login() {
  const { signIn, isAuthenticated, isReady, error: connectionError, refresh } = useAuth()
  const { t } = useLang()
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state ?? {}) as { from?: string; email?: string }
  const [email, setEmail] = useState(state.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  if (isReady && isAuthenticated && !busy) return <Navigate to={state.from ?? '/app'} replace />

  async function enter(address: string, secret: string, target: string, key: string) {
    setError('')
    setBusy(key)
    try {
      await signIn(address, secret)
      navigate(target, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Sign-in failed.', 'Gagal masuk.'))
      setBusy(null)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError(t('Enter your email and password.', 'Masukkan email dan kata sandi.'))
      return
    }
    void enter(email, password, state.from ?? '/app', 'form')
  }

  const demo = (account: DemoAccount) => void enter(account.email, DEMO_PASSWORD, account.home, account.key)

  return (
    <AuthLayout>
      <div className="mb-5 animate-fade-up rounded-3xl border border-apricot-200 bg-gradient-to-br from-apricot-50 via-surface to-cream p-5 shadow-soft">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Try Lumify in one click', 'Coba Lumify dengan satu klik')}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
          {t(
            'Two demo accounts with a realistic month of data. No sign-up needed.',
            'Dua akun demo dengan data sebulan yang realistis. Tanpa perlu daftar.',
          )}
        </p>
        <div className="mt-4 grid gap-2.5">
          {demoAccounts.map((account) => {
            const Icon = account.key === 'user' ? Sprout : HandHeart
            return (
              <button
                key={account.key}
                type="button"
                disabled={busy !== null}
                onClick={() => demo(account)}
                className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-3.5 text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-apricot-300 hover:shadow-soft disabled:opacity-60"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream text-apricot-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-brown-dark">
                    {t('Enter as', 'Masuk sebagai')} {account.name}
                  </span>
                  <span className="block text-xs text-ink-secondary">{t(account.role)}</span>
                </span>
                {busy === account.key ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-apricot border-t-transparent" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-apricot-700 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                )}
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
          {t('Or sign in manually:', 'Atau masuk manual:')} <span className="font-medium text-ink-secondary">nadia@lumify.id</span> /{' '}
          <span className="font-medium text-ink-secondary">ratna@lumify.id</span> · {t('password', 'kata sandi')}{' '}
          <span className="font-medium text-ink-secondary">{DEMO_PASSWORD}</span>
        </p>
      </div>

      <AuthCard
        title={t('Welcome back', 'Selamat datang kembali')}
        subtitle={t('Sign in to continue your check-ins and conversations.', 'Masuk untuk melanjutkan check-in dan percakapanmu.')}
      >
        <form onSubmit={submit} className="space-y-5" noValidate>
          {(error || connectionError) && <FormAlert>{error || connectionError}</FormAlert>}
          <Input
            label={t('Email', 'Email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail className="h-4 w-4" />}
            placeholder={t('you@example.com', 'kamu@contoh.com')}
            maxLength={254}
            required
          />
          <PasswordInput label={t('Password', 'Kata sandi')} value={password} onChange={setPassword} autoComplete="current-password" />
          <Button type="submit" loading={busy === 'form'} disabled={busy !== null && busy !== 'form'} fullWidth size="lg">
            {t('Sign in', 'Masuk')}
            {busy !== 'form' && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </Button>
          {connectionError && (
            <Button type="button" variant="ghost" fullWidth onClick={() => void refresh()}>
              {t('Retry connection', 'Coba sambungkan lagi')}
            </Button>
          )}
        </form>
        <p className="mt-6 text-center text-sm text-ink-secondary">
          {t('New to Lumify?', 'Baru di Lumify?')}{' '}
          <Link to="/signup" className="font-semibold text-brown-dark underline-offset-4 hover:underline">
            {t('Create an account', 'Buat akun')}
          </Link>
        </p>
      </AuthCard>
      <p className="mt-6 text-center text-xs text-ink-muted">
        <Link className="underline-offset-4 hover:underline" to="/">
          {t('← Back to Lumify', '← Kembali ke Lumify')}
        </Link>
      </p>
    </AuthLayout>
  )
}
