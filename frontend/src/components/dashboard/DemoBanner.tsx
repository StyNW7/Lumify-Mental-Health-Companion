import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Sparkles } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import { DEMO_PASSWORD, demoAccounts } from '../../lib/demo'

/** Shown only on the shared demo accounts: explains the demo and switches view. */
export function DemoBanner() {
  const { profile, signOut, signIn } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!profile?.demo) return null
  const current = demoAccounts.find((a) => a.email === profile.email) ?? demoAccounts[0]
  const other = demoAccounts.find((a) => a.key !== current.key) ?? demoAccounts[1]

  async function switchView() {
    setBusy(true)
    setError('')
    try {
      await signOut()
      await signIn(other.email, DEMO_PASSWORD)
      navigate(other.home, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-apricot-200 bg-gradient-to-r from-apricot-50 via-surface to-cream px-4 py-3 shadow-card sm:flex-row sm:items-center">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-apricot text-white">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-sm leading-relaxed text-ink-secondary">
        <span className="font-semibold text-brown-dark">
          {t('Demo account', 'Akun demo')} · {current.name} ({t(current.role)})
        </span>{' '}
        {t(
          'Feel free to try everything. The data refreshes every night.',
          'Silakan coba semua fitur. Data diperbarui setiap malam.',
        )}
        {error && <span className="block text-xs text-terracotta-dark">{error}</span>}
      </p>
      <button
        type="button"
        onClick={() => void switchView()}
        disabled={busy}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brown-dark px-4 py-2 text-sm font-semibold text-cream transition hover:-translate-y-px disabled:opacity-60"
      >
        <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        {other.key === 'guardian'
          ? t('See the guardian view (Ratna)', 'Lihat sisi pendamping (Ratna)')
          : t('See the user view (Nadia)', 'Lihat sisi pengguna (Nadia)')}
      </button>
    </div>
  )
}
