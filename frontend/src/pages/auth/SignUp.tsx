import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Mail, UserRound } from 'lucide-react'
import { AuthLayout } from '../../layouts/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import { AuthCard, FormAlert, PasswordInput, PasswordStrength, passwordProblem } from './shared'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function SignUp() {
  const { signUp, isAuthenticated, isReady } = useAuth()
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agree, setAgree] = useState(false)
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (isReady && isAuthenticated && !busy) return <Navigate to="/app" replace />

  const problems = {
    name: !name.trim() ? t('Tell us what to call you.', 'Beri tahu kami nama panggilanmu.') : '',
    email: !EMAIL.test(email.trim()) ? t('Enter a valid email address.', 'Masukkan alamat email yang valid.') : '',
    password: passwordProblem(password, lang),
    confirm: confirm !== password ? t('The passwords do not match.', 'Kata sandi tidak sama.') : '',
    agree: !agree ? t('Please accept to continue.', 'Setujui terlebih dahulu untuk melanjutkan.') : '',
  }
  const invalid = Object.values(problems).some(Boolean)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setTouched(true)
    setError('')
    if (invalid) return
    setBusy(true)
    try {
      await signUp({ name, email, password })
      navigate('/onboarding', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Sign-up failed.', 'Pendaftaran gagal.'))
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      quote={t('You do not have to carry it all alone.', 'Kamu tidak harus memikul semuanya sendirian.')}
      attribution={t('Start gently', 'Mulai perlahan')}
    >
      <AuthCard
        title={t('Create your Lumify space', 'Buat ruang Lumify-mu')}
        subtitle={t('Free, private, and yours. It takes under a minute.', 'Gratis, privat, dan milikmu. Kurang dari satu menit.')}
      >
        <form onSubmit={submit} className="space-y-5" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <Input
            label={t('What should Lumify call you?', 'Lumify sebaiknya memanggilmu apa?')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="nickname"
            icon={<UserRound className="h-4 w-4" />}
            maxLength={80}
            required
            autoFocus
            error={touched ? problems.name : undefined}
          />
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
            error={touched ? problems.email : undefined}
          />
          <PasswordInput
            label={t('Password', 'Kata sandi')}
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint={t('8+ characters with a letter and a number.', 'Minimal 8 karakter, ada huruf dan angka.')}
            error={touched ? problems.password : undefined}
          />
          <PasswordStrength password={password} />
          <PasswordInput
            label={t('Confirm password', 'Ulangi kata sandi')}
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            error={touched ? problems.confirm : undefined}
          />
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream-tint p-4 text-sm leading-relaxed text-ink-secondary">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brown"
            />
            <span>
              {t(
                'I understand Lumify is a supportive companion, not a medical or emergency service. In an emergency I will call 112.',
                'Saya paham Lumify adalah teman pendukung, bukan layanan medis atau darurat. Dalam keadaan darurat saya akan menghubungi 112.',
              )}
              {touched && problems.agree && (
                <span className="mt-1 block text-xs font-medium text-terracotta-dark">{problems.agree}</span>
              )}
            </span>
          </label>
          <Button type="submit" loading={busy} fullWidth size="lg">
            {t('Create account', 'Buat akun')}
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-ink-secondary">
          {t('Already have an account?', 'Sudah punya akun?')}{' '}
          <Link to="/login" className="font-semibold text-brown-dark underline-offset-4 hover:underline">
            {t('Sign in', 'Masuk')}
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
