import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BellRing, Check, Send } from 'lucide-react'
import type { Alert } from '../../api/schema'
import { api } from '../../api/client'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/Feedback'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import { RemoteState, Feedback } from '../connected/shared'
import { useAction, useRemote } from '../connected/state'
import { isMissed, isOpen, reasonMeta, useRelativeTime } from './lib'
import { ReachOutDialog } from './shared'

/** Compact alert list for the notification drawer. Works for any recipient. */
export function AlertFeed({ fullPage, onNavigate }: { fullPage?: string; onNavigate?: () => void }) {
  const remote = useRemote<Alert[]>('/v1/alerts', true)
  const { t } = useLang()
  const [now, setNow] = useState(() => Date.now())
  const alerts = remote.value ?? []
  const open = alerts.filter((a) => isOpen(a, now))
  const recent = [...open, ...alerts.filter((a) => !isOpen(a, now))].slice(0, 6)
  return (
    <div className="space-y-4">
      <RemoteState remote={remote} />
      {!remote.loading && !remote.error && !alerts.length ? (
        <EmptyState
          icon={BellRing}
          bear="sleeping"
          title={t('All quiet', 'Semua tenang')}
          description={t('Alerts appear here when someone you support asks for help.', 'Peringatan muncul di sini saat orang yang kamu dampingi meminta bantuan.')}
        />
      ) : null}
      {open.length ? (
        <p className="rounded-2xl bg-terracotta-soft px-3.5 py-2.5 text-sm font-medium text-terracotta-dark">
          {t(`${open.length} alert${open.length > 1 ? 's' : ''} waiting for you`, `${open.length} peringatan menunggumu`)}
        </p>
      ) : null}
      <ul className="space-y-3">
        {recent.map((a) => (
          <FeedItem
            key={`${a.id}:${a.state}`}
            alert={a}
            now={now}
            onChanged={() => {
              setNow(Date.now())
              remote.reload()
            }}
          />
        ))}
      </ul>
      {fullPage && alerts.length ? (
        <Link to={fullPage} onClick={onNavigate} className="inline-flex items-center gap-1 text-sm font-semibold text-apricot-700 hover:underline">
          {t('See all alerts and history', 'Lihat semua peringatan dan riwayat')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  )
}

function FeedItem({ alert: a, now, onChanged }: { alert: Alert; now: number; onChanged: () => void }) {
  const { t } = useLang()
  const action = useAction()
  const relative = useRelativeTime()
  const [reaching, setReaching] = useState(false)
  const meta = reasonMeta[a.reason]
  const Icon = meta.icon
  const openNow = isOpen(a, now)
  return (
    <li className={cn('rounded-2xl border p-3.5', openNow ? 'border-terracotta/35 bg-terracotta-soft/40' : 'border-line bg-surface')}>
      <div className="flex items-start gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', openNow ? 'bg-terracotta text-white' : 'bg-cream text-brown')}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug text-brown-dark">{t(meta.title(a.subject_display_name))}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{relative(a.created_at, now)}</p>
        </div>
        <Badge tone={openNow ? 'terracotta' : a.acknowledged_at ? 'sage' : isMissed(a) ? 'amber' : 'neutral'} dot pulse={openNow}>
          {openNow ? t('Open', 'Terbuka') : a.acknowledged_at ? t('Answered', 'Direspons') : t('Expired', 'Kedaluwarsa')}
        </Badge>
      </div>
      <Feedback error={action.error} />
      {openNow ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            loading={action.busy}
            onClick={() =>
              void action.run(async () => {
                await api(`/v1/alerts/${a.id}/acknowledge`, { method: 'POST' })
                onChanged()
              }, '')
            }
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {t('I have seen this', 'Sudah aku lihat')}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => setReaching(true)}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {t('Reach out', 'Sapa')}
          </Button>
        </div>
      ) : null}
      <ReachOutDialog open={reaching} onClose={() => setReaching(false)} name={a.subject_display_name} alertId={a.id} />
    </li>
  )
}
