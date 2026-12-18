import { cn } from '../../lib/cn'
import type { ReactNode } from 'react'
import { PageHeader, EmptyState } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { NotebookPen } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { useLang } from '../../i18n'

export function Screen({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-5">
      <PageHeader title={title} description={description} />
      {children}
    </div>
  )
}
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Card padding="lg" className={cn('space-y-4', className)}>
      {children}
    </Card>
  )
}
export function Feedback({ error, message }: { error?: string; message?: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-terracotta-dark">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-sage-deep">
          {message}
        </p>
      )}
    </>
  )
}
export function RemoteState({
  remote,
  empty,
}: {
  remote: { error: string; loading: boolean; reload: () => void }
  empty?: boolean
}) {
  const { t } = useLang()
  if (remote.loading)
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">{t('Loading…', 'Memuat…')}</span>
        <div className="skeleton h-5 w-2/3" />
        <div className="skeleton h-5 w-1/2" />
      </div>
    )
  if (remote.error)
    return (
      <div>
        <Feedback error={remote.error} />
        <Button type="button" variant="ghost" onClick={remote.reload}>
          {t('Retry', 'Coba lagi')}
        </Button>
      </div>
    )
  return empty ? (
    <EmptyState
      icon={NotebookPen}
      bear="reading"
      title={t('Nothing here yet', 'Belum ada apa-apa')}
      description={t('Saved information will appear here when it is available.', 'Informasi yang tersimpan akan muncul di sini.')}
    />
  ) : null
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-2 text-sm font-medium">
      <span className="text-brown-dark">{label}</span>
      {children}
    </label>
  )
}
