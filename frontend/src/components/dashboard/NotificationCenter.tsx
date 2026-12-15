import { Bell } from 'lucide-react'
import { Drawer } from '../ui/Modal'
import { AlertsPage } from '../../pages/connected/Connections'
import { useLang } from '../../i18n'
import type { Role } from '../../types'
export function NotificationCenter({ open, onClose }: { open: boolean; onClose: () => void; audience: Role }) {
  const { t } = useLang()
  return (
    <Drawer open={open} onClose={onClose} title={t('Alerts', 'Peringatan')}>
      {open && (
        <div className="p-5">
          <AlertsPage />
        </div>
      )}
    </Drawer>
  )
}
export function NotificationBell({ onClick }: { audience: Role; onClick: () => void }) {
  const { t } = useLang()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('Open alerts', 'Buka peringatan')}
      title={t('Alerts', 'Peringatan')}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300"
    >
      <Bell className="h-[18px] w-[18px]" />
    </button>
  )
}
