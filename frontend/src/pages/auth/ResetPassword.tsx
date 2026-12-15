import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../../layouts/AuthLayout'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import { AuthCard, FormAlert, PasswordInput, PasswordStrength, passwordProblem } from './shared'

/** The reset token travels in the URL fragment, so it never reaches server logs. */
function readToken() {
  const hash = new URLSearchParams(window.location.hash.slice(1))
  return hash.get('token') ?? ''
}

export default function ResetPassword() {
  const { resetPassword } = useAuth()
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const [token] = useState(readToken)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Drop the token from the address bar once it has been read.
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname)
  }, [])

  const problem = passwordProblem(password, lang)
  const mismatch = confirm !== password ? t('The passwords do not match.', 'Kata sandi tidak sama.') : ''

  async function submit(event: FormEvent) {
    event.preventDefault()
    setTouched(true)
    setError('')
    if (problem || mismatch) return
    setBusy(true)
    try {
      await resetPassword(token, password)
      navigate('/login', { replace: true, state: { notice: 'reset' } })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Something went wrong.', 'Terjadi kesalahan.'))
      setBusy(false)
    }
  }

  if (token.length < 20)
    return (
      <AuthLayout>
        <AuthCard
          title={t('This link is not complete', 'Tautan ini tidak lengkap')}
          subtitle={t(
            'Open the link from your email again, or request a new one.',
            'Buka lagi tautan dari email kamu, atau minta tautan baru.',
          )}
        >
          <Link
            to="/forgot-password"
            className="inline-flex h-11 w-full items-center justify-center rounded-2xl bg-gradient-to-b from-apricot-400 to-apricot px-5 text-sm font-semibold text-white shadow-apricot-glow"
          >
            {t('Request a new link', 'Minta tautan baru')}
          </Link>
        </AuthCard>
      </AuthLayout>
    )

  return (
    <AuthLayout
      quote={t('Every fresh start counts.', 'Setiap awal yang baru itu berarti.')}
      attribution={t('Account recovery', 'Pemulihan akun')}
    >
      <AuthCard
        title={t('Set a new password', 'Buat kata sandi baru')}
        subtitle={t('For your security, this signs you out on every device.', 'Demi keamanan, kamu akan keluar dari semua perangkat.')}
      >
        <form onSubmit={submit} className="space-y-5" noValidate>
          {error && (
            <FormAlert>
              {error}{' '}
              <Link to="/forgot-password" className="font-semibold underline">
                {t('Request a new link', 'Minta tautan baru')}
              </Link>
            </FormAlert>
          )}
          <PasswordInput
            label={t('New password', 'Kata sandi baru')}
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint={t('8+ characters with a letter and a number.', 'Minimal 8 karakter, ada huruf dan angka.')}
            error={touched && problem ? problem : undefined}
            autoFocus
          />
          <PasswordStrength password={password} />
          <PasswordInput
            label={t('Confirm new password', 'Ulangi kata sandi baru')}
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            error={touched && mismatch ? mismatch : undefined}
          />
          <Button type="submit" loading={busy} fullWidth size="lg">
            {t('Save new password', 'Simpan kata sandi baru')}
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
