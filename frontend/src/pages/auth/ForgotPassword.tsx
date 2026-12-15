import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MailCheck, Mail } from 'lucide-react'
import { AuthLayout } from '../../layouts/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import { AuthCard, FormAlert } from './shared'

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth()
  const { t } = useLang()
  const location = useLocation()
  const [email, setEmail] = useState(((location.state ?? {}) as { email?: string }).email ?? '')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('Enter a valid email address.', 'Masukkan alamat email yang valid.'))
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Something went wrong.', 'Terjadi kesalahan.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      quote={t('Every fresh start counts.', 'Setiap awal yang baru itu berarti.')}
      attribution={t('Account recovery', 'Pemulihan akun')}
    >
      {sent ? (
        <AuthCard
          title={t('Check your inbox', 'Cek kotak masukmu')}
          subtitle={t(
            `If an account exists for ${email.trim()}, a reset link is on its way. It works for 30 minutes.`,
            `Jika ada akun untuk ${email.trim()}, tautan atur ulang sedang dikirim. Tautan berlaku 30 menit.`,
          )}
        >
          <div className="flex items-center gap-4 rounded-2xl border border-sage/30 bg-sage-soft p-4 text-sm leading-relaxed text-sage-deep">
            <MailCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
            {t('Not there? Look in spam or promotions, or try again in a minute.', 'Belum ada? Cek folder spam atau promosi, atau coba lagi sebentar lagi.')}
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="secondary" fullWidth onClick={() => setSent(false)}>
              {t('Use another email', 'Pakai email lain')}
            </Button>
            <Link
              to="/login"
              state={{ email }}
              className="inline-flex h-11 w-full items-center justify-center rounded-2xl bg-gradient-to-b from-brown-600 to-brown-800 px-5 text-sm font-semibold text-cream shadow-brown-glow transition-transform hover:-translate-y-px"
            >
              {t('Back to sign in', 'Kembali ke halaman masuk')}
            </Link>
          </div>
        </AuthCard>
      ) : (
        <AuthCard
          title={t('Forgot your password?', 'Lupa kata sandi?')}
          subtitle={t(
            'Enter your email and we will send you a link to set a new one.',
            'Masukkan email kamu, kami akan mengirim tautan untuk membuat kata sandi baru.',
          )}
        >
          <form onSubmit={submit} className="space-y-5" noValidate>
            {error && <FormAlert>{error}</FormAlert>}
            <Input
              label={t('Email', 'Email')}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail className="h-4 w-4" />}
              maxLength={254}
              required
              autoFocus
            />
            <Button type="submit" loading={busy} fullWidth size="lg">
              {t('Send reset link', 'Kirim tautan atur ulang')}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-ink-secondary">
            {t('Remembered it?', 'Sudah ingat?')}{' '}
            <Link to="/login" className="font-semibold text-brown-dark underline-offset-4 hover:underline">
              {t('Sign in', 'Masuk')}
            </Link>
          </p>
        </AuthCard>
      )}
    </AuthLayout>
  )
}
