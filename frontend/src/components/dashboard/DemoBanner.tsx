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

  const switchLabel =
    other.key === 'guardian'
      ? t('See the guardian view (Ratna)', 'Lihat sisi pendamping (Ratna)')
      : t('See the user view (Nadia)', 'Lihat sisi pengguna (Nadia)')

  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl border border-apricot-200 bg-gradient-to-r from-apricot-50 via-surface to-cream px-3 py-2.5 shadow-card sm:px-4 sm:py-3">
      <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-apricot text-white sm:flex">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink-secondary sm:text-sm sm:leading-relaxed">
        <span className="font-semibold text-brown-dark">
          {t('Demo account', 'Akun demo')} · {current.name}
        </span>
        <span className="hidden sm:inline"> ({t(current.role)})</span>
        <span className="block sm:inline">
          <span className="hidden sm:inline"> </span>
          {t('Try everything. Data resets every night.', 'Coba semua fitur. Data dipulihkan setiap malam.')}
        </span>
        {error && <span className="block text-xs text-terracotta-dark">{error}</span>}
      </p>
      <button
        type="button"
        onClick={() => void switchView()}
        disabled={busy}
        aria-label={switchLabel}
        title={switchLabel}
        className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-brown-dark px-3 text-sm font-semibold text-cream transition hover:-translate-y-px disabled:opacity-60 sm:h-auto sm:px-4 sm:py-2"
      >
        <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        <span className="sm:hidden">{other.key === 'guardian' ? 'Ratna' : 'Nadia'}</span>
        <span className="hidden sm:inline">{switchLabel}</span>
      </button>
    </div>
  )
}
