import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Hourglass,
  Lock,
  Phone,
  RefreshCw,
  Send,
  ShieldAlert,
  Timer,
} from 'lucide-react'
import type { Alert } from '../../api/schema'
import { api } from '../../api/client'
import { PageHeader, StatCard } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Controls'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { crisisLines, guideId } from '../../content/guardian'
import { RemoteState, Feedback } from '../connected/shared'
import { date, useAction, useRemote } from '../connected/state'
import { isMissed, isOpen, median, reasonMeta, responseMinutes, useDuration, useRelativeTime } from './lib'
import { ReachOutDialog } from './shared'

const DAY = 86400000
type Filter = 'all' | 'open' | 'answered' | 'missed'

export default function GuardianAlerts() {
  const remote = useRemote<Alert[]>('/v1/alerts', true)
  const { t } = useLang()
  const [now, setNow] = useState(() => Date.now())
  const [filter, setFilter] = useState<Filter>('all')
  const reload = () => {
    setNow(Date.now())
    remote.reload()
  }
  const alerts = useMemo(() => remote.value ?? [], [remote.value])
  const open = alerts.filter((a) => isOpen(a, now))
  const answered = alerts.filter((a) => a.acknowledged_at)
  const missed = alerts.filter(isMissed)
  const typical = median(answered.map((a) => responseMinutes(a)!).filter(Boolean))
  const duration = useDuration()
  const shown = alerts.filter((a) =>
    filter === 'open' ? isOpen(a, now) : filter === 'answered' ? !!a.acknowledged_at : filter === 'missed' ? isMissed(a) : true,
  )

  return (
    <>
      <PageHeader
        title={t('Safety alerts', 'Peringatan keamanan')}
        description={t(
          'A heads-up when someone you support asks for help, or agrees to let you know after Lumify noticed they may need it.',
          'Kabar saat orang yang kamu dampingi meminta bantuan, atau setuju kamu diberi tahu setelah Lumify melihat ia mungkin membutuhkannya.',
        )}
        action={
          <Button type="button" variant="secondary" onClick={reload}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('Refresh', 'Muat ulang')}
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={BellRing} tone={open.length ? 'brown' : 'surface'} label={t('Needs attention', 'Perlu perhatian')} value={String(open.length)} hint={t('Waiting for your response', 'Menunggu responsmu')} />
        <StatCard icon={CheckCircle2} label={t('Answered', 'Direspons')} value={String(answered.length)} hint={t('Last 30 days', '30 hari terakhir')} />
        <StatCard icon={Timer} label={t('Typical response', 'Waktu respons')} value={typical ? duration(typical) : '—'} hint={t('Median time to acknowledge', 'Median waktu hingga ditandai')} />
        <StatCard icon={Hourglass} label={t('Missed', 'Terlewat')} value={String(missed.length)} hint={t('Expired before a response', 'Kedaluwarsa sebelum direspons')} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Card padding="lg">
            <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Last 30 days', '30 hari terakhir')}</h2>
            <p className="mt-1 text-sm text-ink-secondary">{t('Each square is a day. Darker days had an alert.', 'Tiap kotak adalah satu hari. Kotak berwarna berarti ada peringatan.')}</p>
            <ActivityStrip alerts={alerts} now={now} />
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              tabs={[
                { value: 'all', label: t('All', 'Semua'), count: alerts.length },
                { value: 'open', label: t('Needs attention', 'Perlu perhatian'), count: open.length },
                { value: 'answered', label: t('Answered', 'Direspons'), count: answered.length },
                { value: 'missed', label: t('Missed', 'Terlewat'), count: missed.length },
              ]}
            />
          </div>

          <RemoteState remote={remote} empty={!remote.loading && !alerts.length} />
          {alerts.length && !shown.length ? (
            <p className="rounded-3xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-muted">{t('Nothing in this view.', 'Tidak ada di tampilan ini.')}</p>
          ) : null}
          <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-px before:bg-line sm:before:left-[23px]">
            {shown.map((a) => (
              <AlertItem key={`${a.id}:${a.state}`} alert={a} now={now} onChanged={reload} />
            ))}
          </ol>
        </div>

        <aside className="min-w-0 space-y-5 xl:sticky xl:top-24">
          <RespondSteps />
          <CrisisCard />
          <Card padding="lg" className="border-sage/25 bg-sage-soft/40">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
              <Lock className="h-4 w-4 text-sage-deep" aria-hidden="true" />
              {t('How alerts work', 'Cara kerja peringatan')}
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-secondary">
              <li>{t('Nothing is sent without their confirmation.', 'Tidak ada yang dikirim tanpa konfirmasinya.')}</li>
              <li>{t('You see that they need support, never what they said.', 'Kamu tahu ia butuh dukungan, tapi tidak pernah tahu isi ceritanya.')}</li>
              <li>{t('Each alert stays open for 24 hours, then expires.', 'Setiap peringatan terbuka selama 24 jam, lalu kedaluwarsa.')}</li>
              <li>{t('They can stop sharing alerts at any time.', 'Ia bisa berhenti membagikan peringatan kapan saja.')}</li>
            </ul>
          </Card>
        </aside>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */

function ActivityStrip({ alerts, now }: { alerts: Alert[]; now: number }) {
  const { t, lang } = useLang()
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const days = Array.from({ length: 30 }, (_, i) => {
    const start = today.getTime() - (29 - i) * DAY
    const items = alerts.filter((a) => {
      const at = Date.parse(a.created_at)
      return at >= start && at < start + DAY
    })
    return { start, items }
  })
  const tone = (items: Alert[]) =>
    items.some((a) => isOpen(a, now)) ? 'bg-terracotta' : items.some(isMissed) ? 'bg-amber' : items.length ? 'bg-sage' : 'bg-muted-deep/70'
  const label = (start: number) => new Date(start).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })
  return (
    <div className="mt-5">
      <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(30,minmax(0,1fr))]">
        {days.map((d) => (
          <span
            key={d.start}
            title={`${label(d.start)} · ${d.items.length}`}
            aria-label={`${label(d.start)}: ${d.items.length} ${t('alerts', 'peringatan')}`}
            className={cn('aspect-square rounded-[5px]', tone(d.items), d.items.length > 1 && 'ring-2 ring-offset-1 ring-offset-surface ring-sage/40')}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
        <span>{label(days[0].start)}</span>
        <span className="flex flex-wrap gap-3">
          {[
            ['bg-sage', t('Answered', 'Direspons')],
            ['bg-amber', t('Missed', 'Terlewat')],
            ['bg-terracotta', t('Open', 'Terbuka')],
          ].map(([c, l]) => (
            <span key={l} className="inline-flex items-center gap-1.5">
              <span className={cn('h-2.5 w-2.5 rounded-[3px]', c)} />
              {l}
            </span>
          ))}
        </span>
        <span>{t('Today', 'Hari ini')}</span>
      </div>
    </div>
  )
}

function AlertItem({ alert: a, now, onChanged }: { alert: Alert; now: number; onChanged: () => void }) {
  const { t } = useLang()
  const action = useAction()
  const relative = useRelativeTime()
  const duration = useDuration()
  const [reaching, setReaching] = useState(false)
  const meta = reasonMeta[a.reason]
  const Icon = meta.icon
  const openNow = isOpen(a, now)
  const live = Date.parse(a.expires_at) > now && !isMissed(a) && a.state !== 'cancelled'
  const minutes = responseMinutes(a)
  const status: { tone: 'terracotta' | 'sage' | 'amber' | 'neutral'; label: Text } = openNow
    ? { tone: 'terracotta', label: { en: 'Needs attention', id: 'Perlu perhatian' } }
    : a.acknowledged_at
      ? { tone: 'sage', label: { en: 'Answered', id: 'Direspons' } }
      : isMissed(a) || Date.parse(a.expires_at) <= now
        ? { tone: 'amber', label: { en: 'Expired', id: 'Kedaluwarsa' } }
        : { tone: 'neutral', label: { en: 'Closed', id: 'Ditutup' } }

  return (
    <li className="relative flex gap-3 sm:gap-4">
      <span
        className={cn(
          'relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-card sm:h-12 sm:w-12',
          openNow ? 'bg-terracotta text-white' : a.acknowledged_at ? 'bg-sage-soft text-sage-deep' : 'bg-amber-soft text-amber-deep',
        )}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <Card padding="md" className={cn('min-w-0 flex-1', openNow && 'border-terracotta/40 shadow-lift')}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-snug text-brown-dark sm:text-base">{t(meta.title(a.subject_display_name))}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{date(a.created_at)}</span>
              <span aria-hidden="true">·</span>
              <span>{relative(a.created_at, now)}</span>
            </p>
          </div>
          <Badge tone={status.tone} dot pulse={openNow}>
            {t(status.label)}
          </Badge>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{t(meta.detail)}</p>
        {minutes ? (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-1 text-xs font-medium text-sage-deep">
            <Check className="h-3 w-3" aria-hidden="true" />
            {t(`You responded in ${duration(minutes)}`, `Kamu merespons dalam ${duration(minutes)}`)}
          </p>
        ) : null}
        {openNow ? (
          <p className="mt-2 text-xs text-terracotta-dark">
            {t(`Expires ${relative(a.expires_at, now)}`, `Kedaluwarsa ${relative(a.expires_at, now)}`)}
          </p>
        ) : null}
        <Feedback error={action.error} />
        {live ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {openNow ? (
              <Button
                type="button"
                size="sm"
                loading={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(`/v1/alerts/${a.id}/acknowledge`, { method: 'POST' })
                    onChanged()
                  }, t('Marked as seen.', 'Ditandai sudah dilihat.'))
                }
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('I have seen this', 'Sudah aku lihat')}
              </Button>
            ) : null}
            <Button type="button" size="sm" variant={openNow ? 'secondary' : 'outline'} onClick={() => setReaching(true)}>
              <Send className="h-4 w-4" aria-hidden="true" />
              {openNow ? t('Reach out', 'Sapa sekarang') : t('Reach out again', 'Sapa lagi')}
            </Button>
          </div>
        ) : null}
      </Card>
      <ReachOutDialog open={reaching} onClose={() => setReaching(false)} name={a.subject_display_name} alertId={a.id} />
    </li>
  )
}

function RespondSteps() {
  const { t, lang } = useLang()
  const steps: Text[] = [
    { en: 'Take a breath. An alert is a request for connection, not a verdict.', id: 'Tarik napas. Peringatan adalah ajakan terhubung, bukan vonis.' },
    { en: 'Mark it as seen so they know you are there.', id: 'Tandai sudah dilihat agar ia tahu kamu ada.' },
    { en: 'Reach out within the hour with a warm, simple message.', id: 'Sapa dalam satu jam dengan pesan hangat dan sederhana.' },
    { en: 'Listen first. Do not ask what they told Lumify.', id: 'Dengarkan dulu. Jangan tanyakan apa yang ia ceritakan ke Lumify.' },
  ]
  return (
    <Card padding="lg">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
        <ShieldAlert className="h-4 w-4 text-apricot-700" aria-hidden="true" />
        {t('When an alert arrives', 'Saat peringatan datang')}
      </h2>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.en} className="flex gap-3 text-sm leading-relaxed text-ink">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-apricot-100 text-xs font-semibold text-apricot-800">{i + 1}</span>
            {t(s)}
          </li>
        ))}
      </ol>
      <Link
        to={`/app/guardian/coach/${guideId('safety-alert', lang)}`}
        className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-apricot-700 hover:underline"
      >
        {t('Full guide: responding to an alert', 'Panduan lengkap: merespons peringatan')}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </Card>
  )
}

export function CrisisCard() {
  const { t } = useLang()
  return (
    <Card padding="lg" tone="terracotta">
      <h2 className="text-[15px] font-semibold text-terracotta-dark">{t('If they are in danger right now', 'Jika ia dalam bahaya sekarang')}</h2>
      <p className="mt-1 text-sm leading-relaxed text-terracotta-dark/90">
        {t('Stay with them, remove anything harmful, and call for help.', 'Temani, jauhkan benda berbahaya, dan hubungi bantuan.')}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        {crisisLines.map((line) => (
          <a
            key={line.name}
            href={`tel:${line.tel}`}
            className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-card transition hover:-translate-y-px"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white">
              <Phone className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-brown-dark">
                {line.name === line.number ? line.number : `${line.name} · ${line.number}`}
              </span>
              <span className="block text-xs text-ink-muted">{t(line.detail)}</span>
            </span>
          </a>
        ))}
      </div>
    </Card>
  )
}
