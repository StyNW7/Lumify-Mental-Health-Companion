import { Bell } from 'lucide-react'
import { Drawer } from '../ui/Modal'
import { AlertFeed } from '../../pages/guardian/AlertFeed'
import { useLang } from '../../i18n'
import type { Role } from '../../types'
import type { Alert } from '../../api/schema'
import { useRemote } from '../../pages/connected/state'
import { isOpen } from '../../pages/guardian/lib'
export function NotificationCenter({ open, onClose, audience }: { open: boolean; onClose: () => void; audience: Role }) {
  const { t } = useLang()
  return (
    <Drawer open={open} onClose={onClose} title={t('Alerts', 'Peringatan')}>
      {open && (
        <div className="p-5">
          <AlertFeed fullPage={audience === 'guardian' ? '/app/guardian/alerts' : undefined} onNavigate={onClose} />
        </div>
      )}
    </Drawer>
  )
}
export function NotificationBell({ onClick, audience }: { audience: Role; onClick: () => void }) {
  const { t } = useLang()
  // Guardians see a dot while an alert is waiting for them.
  const alerts = useRemote<Alert[]>(audience === 'guardian' ? '/v1/alerts' : null, true)
  const waiting = (alerts.value ?? []).filter((a) => isOpen(a)).length
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={waiting ? t(`Open alerts, ${waiting} waiting`, `Buka peringatan, ${waiting} menunggu`) : t('Open alerts', 'Buka peringatan')}
      title={t('Alerts', 'Peringatan')}
      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300"
    >
      <Bell className="h-[18px] w-[18px]" />
      {waiting ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white ring-2 ring-surface" aria-hidden="true">
          {waiting}
        </span>
      ) : null}
    </button>
  )
}
