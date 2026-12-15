import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Download, KeyRound, Languages, MoonStar, ShieldAlert, Trash2 } from 'lucide-react'
import { api, ApiError } from '../../api/client'
import type { ProfileUpdate, DataJob, SafetyPlan } from '../../api/schema'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { LanguageToggle, ThemeToggle } from '../../components/ui/Toggles'
import { Screen, Panel, Field, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, words } from './state'
import { isValidPhone, normalizePhone } from '../../lib/format'
import { useLang } from '../../i18n'
import { LinksPanel } from './Connections'
import { PasswordInput, PasswordStrength, passwordProblem } from '../auth/shared'

export function SettingsPage() {
  const { profile, saveProfile } = useAuth()
  const { t } = useLang()
  if (!profile) return null
  return (
    <Screen
      title={t('Account settings', 'Pengaturan akun')}
      description={t('Your profile, how Lumify looks, and how you sign in.', 'Profilmu, tampilan Lumify, dan cara kamu masuk.')}
    >
      <AppearancePanel />
      <ProfileForm
        key={profile.version}
        email={profile.email ?? ''}
        value={{
          display_name: profile.display_name,
          roles: profile.roles,
          age_band: profile.age_band,
          locale: profile.locale,
          timezone: profile.timezone,
          shared_phone: profile.shared_phone,
          version: profile.version,
        }}
        save={saveProfile}
      />
      <PasswordPanel />
    </Screen>
  )
}

function AppearancePanel() {
  const { t } = useLang()
  const { isDark } = useTheme()
  return (
    <Panel>
      <h2 className="text-lg font-semibold text-brown-dark">{t('Appearance & language', 'Tampilan & bahasa')}</h2>
      <div className="divide-y divide-line">
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="flex items-start gap-3">
            <Languages className="mt-0.5 h-5 w-5 text-apricot-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-brown-dark">{t('Language', 'Bahasa')}</p>
              <p className="text-xs text-ink-secondary">
                {t('Menus, content and Lumify’s replies follow this choice.', 'Menu, konten, dan balasan Lumify mengikuti pilihan ini.')}
              </p>
            </div>
          </div>
          <LanguageToggle />
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="flex items-start gap-3">
            <MoonStar className="mt-0.5 h-5 w-5 text-apricot-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-brown-dark">{t('Theme', 'Tema')}</p>
              <p className="text-xs text-ink-secondary">
                {isDark
                  ? t('Dark mode is on: easier on the eyes at night.', 'Mode gelap aktif: lebih nyaman di mata saat malam.')
                  : t('Light mode is on.', 'Mode terang aktif.')}
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </Panel>
  )
}

function ProfileForm({
  value,
  email,
  save,
}: {
  value: ProfileUpdate
  email: string
  save: (v: ProfileUpdate) => Promise<void>
}) {
  const { t } = useLang()
  const [form, setForm] = useState(value)
  const action = useAction()
  const phoneHint = t(
    'Use the international format with a country code, for example +6281297894752.',
    'Gunakan format internasional dengan kode negara, misalnya +6281297894752.',
  )
  return (
    <Panel>
      <h2 className="text-lg font-semibold text-brown-dark">{t('Profile', 'Profil')}</h2>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(() => {
            const normalized = normalizePhone(form.shared_phone ?? '')
            if (normalized && !isValidPhone(normalized)) return Promise.reject(new Error(phoneHint))
            const next = { ...form, shared_phone: normalized || null }
            setForm(next)
            return save(next)
          })
        }}
      >
        {email && (
          <Field label={t('Email', 'Email')}>
            <input className={inputClass} value={email} disabled readOnly />
          </Field>
        )}
        <Field label={t('Display name', 'Nama tampilan')}>
          <input
            className={inputClass}
            required
            maxLength={80}
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
          />
        </Field>
        <Field label={t('Shared phone (optional)', 'Nomor telepon untuk dibagikan (opsional)')}>
          <input
            className={inputClass}
            type="tel"
            placeholder="+6281297894752"
            value={form.shared_phone ?? ''}
            onChange={(e) => setForm({ ...form, shared_phone: e.target.value || null })}
            onBlur={(e) => setForm({ ...form, shared_phone: normalizePhone(e.target.value) || null })}
          />
        </Field>
        <p className="text-xs text-ink-secondary">
          {t(
            'This number can be included in reach-out information you authorize.',
            'Nomor ini bisa disertakan dalam informasi kontak darurat yang kamu izinkan.',
          )}
        </p>
        <Field label={t('Timezone', 'Zona waktu')}>
          <input
            className={inputClass}
            required
            value={form.timezone}
            onChange={(e) => setForm({ ...form, timezone: e.target.value })}
          />
        </Field>
        <Button type="submit" loading={action.busy}>
          {t('Save profile', 'Simpan profil')}
        </Button>
        <Feedback {...action} />
      </form>
    </Panel>
  )
}

function PasswordPanel() {
  const { changePassword, profile } = useAuth()
  const { t, lang } = useLang()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [touched, setTouched] = useState(false)
  const action = useAction()
  const problem = passwordProblem(next, lang)
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <KeyRound className="mt-1 h-5 w-5 text-apricot-700" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-semibold text-brown-dark">{t('Password', 'Kata sandi')}</h2>
          <p className="text-sm text-ink-secondary">
            {t('Changing it signs you out on your other devices.', 'Menggantinya akan mengeluarkan akunmu dari perangkat lain.')}
          </p>
        </div>
      </div>
      {profile?.demo ? (
        <p className="rounded-2xl border border-apricot-200 bg-apricot-50 p-4 text-sm text-brown-dark">
          {t(
            'This is a shared demo account, so its password stays the same for everyone. Create your own account to try changing a password.',
            'Ini akun demo bersama, jadi kata sandinya tetap sama untuk semua orang. Buat akunmu sendiri untuk mencoba mengganti kata sandi.',
          )}
        </p>
      ) : (
      <form
        className="max-w-md space-y-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          setTouched(true)
          if (problem || !current) return
          void action
            .run(() => changePassword(current, next), t('Password updated.', 'Kata sandi diperbarui.'))
            .then((ok) => {
              if (ok) {
                setCurrent('')
                setNext('')
                setTouched(false)
              }
            })
        }}
      >
        <PasswordInput
          label={t('Current password', 'Kata sandi saat ini')}
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
        />
        <PasswordInput
          label={t('New password', 'Kata sandi baru')}
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          hint={t('8+ characters with a letter and a number.', 'Minimal 8 karakter, ada huruf dan angka.')}
          error={touched && problem ? problem : undefined}
        />
        <PasswordStrength password={next} />
        <Button type="submit" variant="dark" loading={action.busy}>
          {t('Change password', 'Ganti kata sandi')}
        </Button>
        <Feedback {...action} />
      </form>
      )}
    </Panel>
  )
}

/** Export and deletion need the password again; this modal asks for it. */
function ConfirmPassword({
  open,
  onClose,
  onConfirmed,
  title,
}: {
  open: boolean
  onClose: () => void
  onConfirmed: () => Promise<void>
  title: string
}) {
  const { reauthenticate } = useAuth()
  const { t } = useLang()
  const [password, setPassword] = useState('')
  const action = useAction()
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={t('For your safety, confirm your password first.', 'Demi keamananmu, konfirmasi kata sandimu dulu.')}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void action
            .run(async () => {
              await reauthenticate(password)
              await onConfirmed()
            }, '')
            .then((ok) => {
              if (ok) {
                setPassword('')
                onClose()
              }
            })
        }}
      >
        <PasswordInput
          label={t('Password', 'Kata sandi')}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          autoFocus
        />
        <Feedback error={action.error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t('Cancel', 'Batal')}
          </Button>
          <Button type="submit" loading={action.busy} disabled={!password}>
            {t('Confirm', 'Konfirmasi')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function PrivacyPage() {
  const { t } = useLang()
  const { profile } = useAuth()
  const demo = !!profile?.demo
  const action = useAction()
  const [job, setJob] = useState<DataJob | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [scope, setScope] = useState<'history' | 'account'>('history')
  const [pollError, setPollError] = useState('')
  const [pending, setPending] = useState<null | 'export' | 'delete'>(null)
  const word = t('delete', 'hapus')

  useEffect(() => {
    if (!job || ['ready', 'complete', 'failed', 'expired'].includes(job.state)) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      api<DataJob>(job.receipt ? `/v1/deletion-status/${job.id}` : `/v1/data-jobs/${job.id}`, {
        receipt: job.receipt ?? undefined,
        signal: controller.signal,
      })
        .then((next) => {
          if (!controller.signal.aborted) {
            setPollError('')
            setJob({ ...next, receipt: job.receipt ?? next.receipt })
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) setPollError(e.message)
        })
    }, 2000)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [job])

  const requestExport = async () =>
    setJob(await api<DataJob>('/v1/exports', { method: 'POST', body: { format: 'json' } }))
  const requestDeletion = async () => {
    setJob(await api<DataJob>('/v1/deletions', { method: 'POST', body: { scope, confirmation: 'delete' } }))
    setConfirmation('')
  }
  // History deletion does not need a fresh password; account deletion and export do.
  const needsPassword = (err: unknown) => err instanceof ApiError && err.status === 403 && err.code === 'forbidden'
  const busyJob = !!job && !['ready', 'complete', 'failed', 'expired'].includes(job.state)

  return (
    <Screen
      title={t('Privacy and data', 'Privasi dan data')}
      description={t(
        'You own your data. See who can see it, take a copy, or delete it.',
        'Datamu milikmu. Lihat siapa yang bisa melihatnya, unduh salinannya, atau hapus.',
      )}
    >
      <LinksPanel />
      <Panel>
        <div className="flex items-start gap-3">
          <Download className="mt-1 h-5 w-5 text-apricot-700" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-brown-dark">{t('Export your data', 'Ekspor datamu')}</h2>
            <p className="text-sm text-ink-secondary">
              {t('Download everything Lumify keeps for you as a JSON file.', 'Unduh semua yang disimpan Lumify untukmu dalam file JSON.')}
            </p>
          </div>
        </div>
        <Feedback error={pollError} />
        {pollError && (
          <Button type="button" variant="ghost" onClick={() => setJob(job ? { ...job } : null)}>
            {t('Retry job status', 'Cek ulang status')}
          </Button>
        )}
        <Button type="button" variant="secondary" disabled={action.busy || busyJob} onClick={() => setPending('export')}>
          {t('Request JSON export', 'Minta ekspor JSON')}
        </Button>
        {job && (
          <div role="status" className="rounded-2xl border border-line bg-cream-tint p-4 text-sm">
            <p className="font-medium text-brown-dark">
              {words(job.kind)}: {words(job.state)}
            </p>
            {job.state === 'ready' && job.kind === 'export' && (
              <a className="mt-2 inline-block font-semibold text-apricot-700 underline" href={`/v1/data-jobs/${job.id}/download`} download>
                {t('Download export', 'Unduh hasil ekspor')}
              </a>
            )}
            {job.receipt && (
              <p className="mt-2 break-all text-xs text-ink-secondary">
                {t(
                  'Keep this deletion receipt privately until the job completes:',
                  'Simpan tanda terima penghapusan ini secara pribadi sampai prosesnya selesai:',
                )}{' '}
                {job.receipt}
              </p>
            )}
          </div>
        )}
        <Feedback {...action} />
      </Panel>
      <Panel>
        <div className="flex items-start gap-3">
          <Trash2 className="mt-1 h-5 w-5 text-terracotta" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-brown-dark">{t('Delete data', 'Hapus data')}</h2>
            <p className="text-sm text-ink-secondary">
              {t(`This cannot be undone. Type “${word}” to confirm.`, `Ini tidak bisa dibatalkan. Ketik “${word}” untuk konfirmasi.`)}
            </p>
          </div>
        </div>
        <Field label={t('What to delete', 'Yang ingin dihapus')}>
          <select className={inputClass} value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
            <option value="history">{words('history')}</option>
            <option value="account">{words('account')}</option>
          </select>
        </Field>
        <Field label={t('Confirmation', 'Konfirmasi')}>
          <input
            className={inputClass}
            value={confirmation}
            placeholder={word}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
        </Field>
        {demo && (
          <p className="text-xs text-ink-secondary">
            {t('Deletion is turned off on the shared demo account.', 'Penghapusan dinonaktifkan di akun demo bersama.')}
          </p>
        )}
        {scope === 'account' && (
          <p className="flex items-start gap-2 text-xs text-terracotta-dark">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('Deleting the account signs you out everywhere and frees your email.', 'Menghapus akun akan mengeluarkanmu dari semua perangkat dan membebaskan emailmu.')}
          </p>
        )}
        <Button
          type="button"
          variant="danger"
          disabled={demo || action.busy || confirmation.trim().toLowerCase() !== word}
          onClick={() => {
            if (scope === 'account') {
              setPending('delete')
              return
            }
            void action.run(requestDeletion, t('Deletion requested.', 'Penghapusan diminta.'))
          }}
        >
          {scope === 'account' ? t('Delete my account', 'Hapus akunku') : t('Delete saved history', 'Hapus riwayat tersimpan')}
        </Button>
      </Panel>
      <ConfirmPassword
        open={pending !== null}
        onClose={() => setPending(null)}
        title={pending === 'export' ? t('Confirm export', 'Konfirmasi ekspor') : t('Confirm account deletion', 'Konfirmasi penghapusan akun')}
        onConfirmed={async () => {
          try {
            if (pending === 'export') await requestExport()
            else await requestDeletion()
          } catch (err) {
            if (needsPassword(err)) throw new Error(t('Please confirm your password again.', 'Konfirmasi kata sandimu lagi.'))
            throw err
          }
        }}
      />
    </Screen>
  )
}

export function SafetyPlanPanel() {
  const { t } = useLang()
  const remote = useRemote<SafetyPlan>('/v1/safety-plan')
  return (
    <Panel>
      <h2 className="text-lg font-semibold text-brown-dark">{t('My safety plan', 'Rencana keselamatanku')}</h2>
      <p className="text-sm text-ink-secondary">
        {t(
          'Small steps you can take when things feel heavy: people to call, places that calm you, reasons to keep going.',
          'Langkah kecil saat semuanya terasa berat: orang yang bisa dihubungi, tempat yang menenangkan, alasan untuk terus melangkah.',
        )}
      </p>
      <RemoteState remote={remote} />
      {remote.value && <PlanForm key={remote.value.version} plan={remote.value} reload={remote.reload} />}
    </Panel>
  )
}
function PlanForm({ plan, reload }: { plan: SafetyPlan; reload: () => void }) {
  const { t } = useLang()
  const [text, setText] = useState(plan.steps.join('\n'))
  const action = useAction()
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        void action.run(async () => {
          await api('/v1/safety-plan', {
            method: 'PUT',
            body: {
              version: plan.version,
              steps: text
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            },
          })
          reload()
        })
      }}
    >
      <Field label={t('Steps (one per line, up to 10)', 'Langkah (satu per baris, maksimal 10)')}>
        <textarea
          className={inputClass}
          rows={6}
          value={text}
          placeholder={t('Call Mom\nWalk around the block\nBreathe 4-4-6', 'Telepon Ibu\nJalan kaki keliling kompleks\nNapas 4-4-6')}
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <Button type="submit" loading={action.busy}>
        {t('Save plan', 'Simpan rencana')}
      </Button>
      <Feedback {...action} />
    </form>
  )
}
