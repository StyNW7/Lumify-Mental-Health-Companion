import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Mail } from 'lucide-react'
import { AuthLayout } from '../../layouts/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import { AuthCard, FormAlert, PasswordInput } from './shared'

export default function Login() {
  const { signIn, isAuthenticated, isReady, error: connectionError, refresh } = useAuth()
  const { t } = useLang()
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state ?? {}) as { from?: string; notice?: 'reset' | 'signedOut'; email?: string }
  const [email, setEmail] = useState(state.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (isReady && isAuthenticated && !busy) return <Navigate to={state.from ?? '/app'} replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError(t('Enter your email and password.', 'Masukkan email dan kata sandi.'))
      return
    }
    setBusy(true)
    try {
      await signIn(email, password)
      navigate(state.from ?? '/app', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Sign-in failed.', 'Gagal masuk.'))
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <AuthCard
        title={t('Welcome back', 'Selamat datang kembali')}
        subtitle={t('Sign in to continue your check-ins and conversations.', 'Masuk untuk melanjutkan check-in dan percakapanmu.')}
      >
        <form onSubmit={submit} className="space-y-5" noValidate>
          {state.notice === 'reset' && (
            <FormAlert tone="success">
              {t('Your password was updated. Sign in with your new password.', 'Kata sandimu sudah diperbarui. Masuk dengan kata sandi baru.')}
            </FormAlert>
          )}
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
            autoFocus={!state.email}
          />
          <PasswordInput
            label={t('Password', 'Kata sandi')}
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            autoFocus={!!state.email}
          />
          <div className="-mt-1 flex justify-end">
            <Link
              to="/forgot-password"
              state={{ email }}
              className="text-sm font-medium text-apricot-700 underline-offset-4 hover:underline"
            >
              {t('Forgot password?', 'Lupa kata sandi?')}
            </Link>
          </div>
          <Button type="submit" loading={busy} fullWidth size="lg">
            {t('Sign in', 'Masuk')}
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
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
