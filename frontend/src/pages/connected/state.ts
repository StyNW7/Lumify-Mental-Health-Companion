import { useEffect, useRef, useState, useCallback } from 'react'
import { api, list } from '../../api/client'
import { currentLang } from '../../i18n/core.ts'
export function useRemote<T>(path: string | null, collection = false) {
  const [state, setState] = useState<{
    path: string | null
    value?: T
    error: string
    revision: number
  }>({ path: null, error: '', revision: -1 })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    if (path) {
      const request = collection
        ? list(path, controller.signal)
        : api(path, { signal: controller.signal })
      request
        .then((value) => {
          if (!controller.signal.aborted)
            setState({ path, value: value as T, error: '', revision })
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setState({ path, error: e.message, revision })
        })
    }
    return () => controller.abort()
  }, [path, collection, revision])
  return {
    value:
      state.path === path && state.revision === revision
        ? state.value
        : undefined,
    error:
      state.path === path && state.revision === revision ? state.error : '',
    loading: !!path && (state.path !== path || state.revision !== revision),
    reload: useCallback(() => setRevision((n) => n + 1), []),
  }
}
export function useAction() {
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const run = useCallback(
    async (work: () => Promise<unknown>, success?: string) => {
      if (lock.current) return false
      lock.current = true
      setBusy(true)
      setError('')
      setMessage('')
      try {
        await work()
        setMessage(success ?? (currentLang() === 'id' ? 'Tersimpan.' : 'Saved.'))
        return true
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : currentLang() === 'id'
              ? 'Permintaan gagal. Coba lagi.'
              : 'Request failed. Please try again.',
        )
        return false
      } finally {
        lock.current = false
        setBusy(false)
      }
    },
    [],
  )
  return { busy, error, message, run }
}
export const inputClass =
  'w-full rounded-xl border border-line bg-background p-3 text-ink'
export const date = (value: string) =>
  new Date(value).toLocaleString(currentLang() === 'id' ? 'id-ID' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

/** Human labels for the API's enum values, in both languages. */
const labels: Record<string, [string, string]> = {
  very_low: ['Very low', 'Sangat rendah'],
  low: ['Low', 'Rendah'],
  neutral: ['Neutral', 'Biasa saja'],
  good: ['Good', 'Baik'],
  very_good: ['Very good', 'Sangat baik'],
  unknown: ['Not sure', 'Tidak yakin'],
  export: ['Export', 'Ekspor'],
  delete_history: ['Delete history', 'Hapus riwayat'],
  delete_account: ['Delete account', 'Hapus akun'],
  queued: ['Queued', 'Dalam antrean'],
  running: ['Running', 'Sedang diproses'],
  ready: ['Ready', 'Siap'],
  complete: ['Complete', 'Selesai'],
  failed: ['Failed', 'Gagal'],
  expired: ['Expired', 'Kedaluwarsa'],
  waiting_provider: ['Waiting for provider', 'Menunggu penyedia'],
  pending: ['Pending', 'Menunggu'],
  active: ['Active', 'Aktif'],
  approved: ['Approved', 'Disetujui'],
  revoked: ['Revoked', 'Dicabut'],
  unlinked: ['Not on Lumify yet', 'Belum di Lumify'],
  declined: ['Declined', 'Ditolak'],
  cancelled: ['Cancelled', 'Dibatalkan'],
  confirmed: ['Confirmed', 'Dikonfirmasi'],
  sent: ['Sent', 'Terkirim'],
  delivered: ['Delivered', 'Tersampaikan'],
  acknowledged: ['Acknowledged', 'Sudah dibaca'],
  paired: ['Paired', 'Terhubung'],
  unpaired: ['Not paired', 'Belum terhubung'],
  goal: ['Goal', 'Tujuan'],
  event: ['Event', 'Peristiwa'],
  preference: ['Preference', 'Preferensi'],
  context: ['Context', 'Konteks'],
  person: ['Person', 'Orang'],
  other: ['Other', 'Lainnya'],
  grounding: ['Grounding', 'Grounding'],
  breathing: ['Breathing', 'Pernapasan'],
  reflection: ['Reflection', 'Refleksi'],
  activity: ['Activity', 'Aktivitas'],
  coach: ['Coach', 'Panduan'],
  crisis: ['Crisis line', 'Layanan krisis'],
  professional: ['Professional', 'Profesional'],
  counselor: ['Counsellor', 'Konselor'],
  community: ['Community', 'Komunitas'],
  mood_summary: ['Mood summary', 'Ringkasan suasana hati'],
  safety_alerts: ['Safety alerts', 'Peringatan keamanan'],
  connection_status: ['Connection status', 'Status koneksi'],
  trends: ['Trends', 'Tren'],
  private: ['Private', 'Privat'],
  personal: ['Personal', 'Personal'],
  history: ['Saved history', 'Riwayat tersimpan'],
  account: ['Entire account', 'Seluruh akun'],
  user: ['User', 'Pengguna'],
  guardian: ['Guardian', 'Pendamping'],
  calm: ['Calm', 'Tenang'],
  friendly: ['Friendly', 'Ramah'],
  encouraging: ['Encouraging', 'Menyemangati'],
  friend: ['Friend', 'Teman'],
  family: ['Family', 'Keluarga'],
  trusted: ['Trusted contact', 'Kontak terpercaya'],
  accepted: ['Accepted', 'Diterima'],
  invited: ['Invited', 'Diundang'],
  wellbeing_pulse: ['Wellbeing pulse', 'Denyut kesejahteraan'],
  mood_trend: ['Mood trend', 'Tren mood'],
  trusted_contacts: ['Trusted contacts', 'Kontak terpercaya'],
  safety_plan: ['Safety plan', 'Rencana keselamatan'],
  referral_status: ['Referral status', 'Status rujukan'],
  considering: ['Considering', 'Masih menimbang'],
  contacted: ['Contacted', 'Sudah dihubungi'],
  appointment_reported: ['Appointment made', 'Janji temu dibuat'],
  closed: ['Closed', 'Selesai'],
  awaiting_permission: ['Awaiting your confirmation', 'Menunggu konfirmasimu'],
  saved: ['Saved', 'Tersimpan'],
  review: ['Ready to review', 'Siap ditinjau'],
  discarded: ['Discarded', 'Dibuang'],
  interrupted: ['Interrupted', 'Terputus'],
  online: ['Online', 'Online'],
  improving: ['Improving', 'Membaik'],
  declining: ['Declining', 'Menurun'],
  steady: ['Steady', 'Stabil'],
  stable: ['Stable', 'Stabil'],
  insufficient_data: ['Not enough data', 'Data belum cukup'],
  offline: ['Offline', 'Offline'],
}
export const words = (value: string) => {
  const label = labels[value]
  if (label) return label[currentLang() === 'id' ? 1 : 0]
  const plain = value.replaceAll('_', ' ')
  return plain.charAt(0).toUpperCase() + plain.slice(1)
}

export const moods = [
  'very_low',
  'low',
  'neutral',
  'good',
  'very_good',
  'unknown',
] as const
