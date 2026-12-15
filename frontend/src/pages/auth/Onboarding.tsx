import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { HandHeart, Sprout } from 'lucide-react'
import type { ProfileUpdate } from '../../api/schema'
import { useAuth, homeRouteFor } from '../../context/AuthContext'
import { AuthLayout } from '../../layouts/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { useLang } from '../../i18n'
import { cn } from '../../lib/cn'
import { AuthCard, FormAlert } from './shared'

export default function Onboarding() {
  const { profile, isReady, saveProfile } = useAuth()
  const { t, locale } = useLang()
  const navigate = useNavigate()
  const [name, setName] = useState(profile?.display_name ?? '')
  const [role, setRole] = useState<'user' | 'guardian'>('user')
  const [age, setAge] = useState<ProfileUpdate['age_band']>('unknown')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!isReady)
    return (
      <p role="status" className="p-10 text-center text-ink-secondary">
        {t('Loading your account…', 'Memuat akunmu…')}
      </p>
    )
  if (!profile) return <Navigate to="/login" replace />
  if (profile.eligibility === 'allowed') return <Navigate to="/app" replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return
    setBusy(true)
    setError('')
    try {
      await saveProfile({
        display_name: name.trim() || profile.display_name,
        roles: [role],
        age_band: age,
        locale,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || profile.timezone,
        version: profile.version,
        shared_phone: profile.shared_phone,
      })
      navigate(homeRouteFor(role), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Setup failed. Please try again.', 'Pengaturan gagal. Coba lagi.'))
    } finally {
      setBusy(false)
    }
  }

  const roles = [
    {
      value: 'user' as const,
      icon: Sprout,
      title: t('My own wellbeing', 'Kesejahteraan diriku'),
      text: t('Check in, talk it out, and grow calmer habits.', 'Check-in, bercerita, dan bangun kebiasaan yang lebih tenang.'),
    },
    {
      value: 'guardian' as const,
      icon: HandHeart,
      title: t('Supporting someone', 'Mendampingi seseorang'),
      text: t('See only what they choose to share, and learn how to help.', 'Lihat hanya yang mereka bagikan, dan pelajari cara membantu.'),
    },
  ]
  const ages = [
    { value: '18_plus' as const, label: t('18 or older', '18 tahun ke atas') },
    { value: 'under_18' as const, label: t('Under 18', 'Di bawah 18 tahun') },
  ]

  return (
    <AuthLayout>
      <AuthCard
        title={t('Set up your space', 'Siapkan ruangmu')}
        subtitle={t('Two quick questions so Lumify fits you.', 'Dua pertanyaan singkat agar Lumify sesuai untukmu.')}
      >
        <form onSubmit={submit} className="space-y-6">
          <Input
            label={t('Display name', 'Nama tampilan')}
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
          />
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-brown-dark">{t('I am here for', 'Aku di sini untuk')}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {roles.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    'flex cursor-pointer flex-col gap-2 rounded-2xl border p-4 transition-all duration-200',
                    role === option.value
                      ? 'border-apricot bg-apricot-50 shadow-soft ring-2 ring-apricot/20'
                      : 'border-line bg-surface hover:border-line-strong',
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    className="sr-only"
                    checked={role === option.value}
                    onChange={() => setRole(option.value)}
                  />
                  <option.icon className="h-5 w-5 text-apricot-700" aria-hidden="true" />
                  <span className="text-sm font-semibold text-brown-dark">{option.title}</span>
                  <span className="text-xs leading-relaxed text-ink-secondary">{option.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-brown-dark">
              {t('Your age group', 'Kelompok usiamu')} <span className="text-apricot">*</span>
            </legend>
            <div className="flex gap-3">
              {ages.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    'flex flex-1 cursor-pointer items-center justify-center rounded-2xl border px-4 py-3 text-sm font-medium transition-all',
                    age === option.value
                      ? 'border-brown-dark bg-brown-dark text-cream'
                      : 'border-line bg-surface text-ink-secondary hover:border-line-strong',
                  )}
                >
                  <input
                    type="radio"
                    name="age"
                    className="sr-only"
                    checked={age === option.value}
                    onChange={() => setAge(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
          {age === 'under_18' && (
            <FormAlert>
              {t(
                'This pilot is for adults only. If you are struggling, please talk to a trusted adult, a school counsellor, or call SEJIWA at 119 ext. 8.',
                'Uji coba ini khusus untuk usia dewasa. Jika kamu sedang kesulitan, bicaralah dengan orang dewasa yang kamu percaya, guru BK, atau hubungi SEJIWA di 119 ext. 8.',
              )}
            </FormAlert>
          )}
          {error && <FormAlert>{error}</FormAlert>}
          <Button type="submit" loading={busy} disabled={age !== '18_plus'} fullWidth size="lg">
            {t('Enter my space', 'Masuk ke ruangku')}
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  )
}
