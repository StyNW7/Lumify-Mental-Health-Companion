import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  BookOpenText,
  CalendarCheck,
  Check,
  ClipboardList,
  Copy,
  Eye,
  EyeOff,
  HeartHandshake,
  Lightbulb,
  ListChecks,
  MessageCircleHeart,
  PartyPopper,
  RefreshCw,
  Route,
  Send,
  ShieldCheck,
  Stethoscope,
  Timer,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Alert, ConnectionStatus, Pulse, Subject, Trends } from '../../api/schema'
import { PageHeader, StatCard, EmptyState, AlertCard } from '../../components/ui/Feedback'
import { Card, SectionTitle } from '../../components/ui/Card'
import { Avatar, Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Progress } from '../../components/ui/Controls'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { completeWeeks } from '../../api/dates'
import { greeting, initials } from '../../lib/format'
import { moodByValue } from '../../lib/mood'
import { readStorage, writeStorage } from '../../lib/storage'
import { cn } from '../../lib/cn'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { guideId, messages, starters, supportActions } from '../../content/guardian'
import type { GuideSlot } from '../../content/guardian'
import { TrendChart } from '../connected/TrendChart'
import { RemoteState } from '../connected/shared'
import { useRemote, words } from '../connected/state'
import { LinksPanel } from '../connected/Connections'
import { isMissed, isOpen, median, reasonMeta, responseMinutes, useDuration, useRelativeTime, useSubjects, weekKey } from './lib'
import { ReachOutDialog, SubjectSwitcher } from './shared'

const DAY = 86400000

export default function GuardianOverview() {
  const { user } = useAuth()
  const { t } = useLang()
  const { remote, selected, select } = useSubjects()
  const alerts = useRemote<Alert[]>('/v1/alerts', true)

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.preferredName ?? t('there', 'teman')}.`}
        description={
          selected
            ? t(`Here is how ${selected.display_name} is doing, from what they chose to share with you.`, `Begini kabar ${selected.display_name}, dari apa yang ia pilih untuk dibagikan kepadamu.`)
            : t('You see only what the people you support choose to share.', 'Kamu hanya melihat apa yang dipilih untuk dibagikan oleh orang yang kamu dampingi.')
        }
        action={remote.value ? <SubjectSwitcher subjects={remote.value} value={selected?.id} onChange={select} /> : null}
      />
      <RemoteState remote={remote} />
      {remote.value && !remote.value.length ? (
        <EmptyState
          icon={Users}
          bear="love"
          className="mb-5"
          title={t('No one to support yet', 'Belum ada yang didampingi')}
          description={t(
            'When someone invites you as their guardian, enter their invitation code below. You will see only what they choose to share.',
            'Saat seseorang mengundangmu sebagai pendamping, masukkan kode undangannya di bawah. Kamu hanya melihat apa yang ia pilih untuk dibagikan.',
          )}
        />
      ) : null}
      {selected ? <SubjectDashboard key={selected.id} subject={selected} alerts={alerts.value ?? []} /> : null}
      <SectionTitle className="mt-10">{t('Connections & invitations', 'Koneksi & undangan')}</SectionTitle>
      <LinksPanel />
    </>
  )
}

/* -------------------------------------------------------------------------- */

interface Balance {
  heavy: number
  neutral: number
  good: number
  total: number
}

const emptyBalance = (): Balance => ({ heavy: 0, neutral: 0, good: 0, total: 0 })

function balanceOf(trends?: Trends) {
  const weeks = (trends?.buckets ?? []).map((b) => {
    const out = emptyBalance()
    if (b.state !== 'available') return { start: b.start_date, balance: null }
    for (const c of b.counts) {
      if (c.label === 'very_low' || c.label === 'low') out.heavy += c.count
      else if (c.label === 'neutral') out.neutral += c.count
      else if (c.label === 'good' || c.label === 'very_good') out.good += c.count
      else continue
      out.total += c.count
    }
    return { start: b.start_date, balance: out }
  })
  const total = weeks.reduce((sum, w) => {
    if (!w.balance) return sum
    return { heavy: sum.heavy + w.balance.heavy, neutral: sum.neutral + w.balance.neutral, good: sum.good + w.balance.good, total: sum.total + w.balance.total }
  }, emptyBalance())
  return { weeks, total }
}

function SubjectDashboard({ subject, alerts: allAlerts }: { subject: Subject; alerts: Alert[] }) {
  const { t, lang } = useLang()
  const name = subject.display_name
  const base = `/v1/guardian/subjects/${subject.id}`
  const can = (scope: Subject['scopes'][number]) => subject.scopes.includes(scope)
  const pulse = useRemote<Pulse>(can('wellbeing_pulse') ? `${base}/pulse?${completeWeeks(2)}` : null)
  const trends = useRemote<Trends>(can('mood_trend') ? `${base}/trends?${completeWeeks(4)}` : null)
  const connection = useRemote<ConnectionStatus>(
    subject.scopes.some((s) => ['trusted_contacts', 'safety_plan', 'referral_status'].includes(s)) ? `${base}/connection-status` : null,
  )
  const [now] = useState(() => Date.now())
  const [reach, setReach] = useState<{ alertId?: string; initial?: string } | null>(null)
  const relative = useRelativeTime()
  const duration = useDuration()

  const alerts = allAlerts.filter((a) => a.subject_id === subject.id)
  const open = alerts.filter((a) => isOpen(a, now))
  const month = alerts.filter((a) => now - Date.parse(a.created_at) < 30 * DAY)
  const answered = month.filter((a) => a.acknowledged_at)
  const typical = median(answered.map((a) => responseMinutes(a)!).filter(Boolean))
  const missed = month.filter(isMissed).length
  const { weeks, total } = useMemo(() => balanceOf(trends.value), [trends.value])
  const heavyShare = total.total ? total.heavy / total.total : 0
  const considering = connection.value?.referrals.some((r) => r.state === 'considering') ?? false

  const trend = pulse.value?.trend
  const status: { title: Text; body: Text; tone: string } = !can('wellbeing_pulse')
    ? {
        title: { en: `${name} has not shared a wellbeing pulse`, id: `${name} belum membagikan denyut kesejahteraan` },
        body: { en: 'You can still receive safety alerts and use Parent Coach.', id: 'Kamu tetap bisa menerima peringatan keamanan dan memakai Panduan Pendamping.' },
        tone: 'from-cream via-cream-tint to-surface',
      }
    : trend === 'improving'
      ? {
          title: { en: `Things are looking up for ${name}`, id: `Kondisi ${name} sedang membaik` },
          body: { en: 'More lighter days in the last two weeks. Notice the effort and celebrate it quietly.', id: 'Lebih banyak hari ringan dalam dua minggu terakhir. Perhatikan usahanya dan rayakan dengan sederhana.' },
          tone: 'from-sage-soft via-cream-tint to-surface',
        }
      : trend === 'declining'
        ? {
            title: { en: `${name} may be carrying more lately`, id: `${name} mungkin sedang memikul beban lebih` },
            body: { en: 'More heavy days than the week before. A calm, gentle check-in this week can help.', id: 'Lebih banyak hari berat dari minggu sebelumnya. Sapaan yang tenang dan lembut minggu ini bisa membantu.' },
            tone: 'from-terracotta-soft/70 via-apricot-50 to-surface',
          }
        : trend === 'stable'
          ? {
              title: { en: `${name}'s weeks look steady`, id: `Minggu-minggu ${name} terlihat stabil` },
              body: { en: 'No big change in shared check-ins. Keep the small routines going.', id: 'Tidak ada perubahan besar pada check-in yang dibagikan. Teruskan rutinitas kecil kalian.' },
              tone: 'from-apricot-100 via-apricot-50 to-surface',
            }
          : {
              title: { en: 'Not enough shared check-ins yet', id: 'Check-in yang dibagikan belum cukup' },
              body: { en: `A pattern appears once ${name} checks in a few times a week.`, id: `Pola akan muncul setelah ${name} check-in beberapa kali seminggu.` },
              tone: 'from-cream via-cream-tint to-surface',
            }

  /* Rule-based suggestions from shared data only. */
  const suggestions: { icon: LucideIcon; text: Text; slot?: GuideSlot; to?: string }[] = []
  if (open.length)
    suggestions.push({
      icon: BellRing,
      text: { en: `${name} is waiting to hear from you. A short, warm reply is enough.`, id: `${name} menunggu kabar darimu. Balasan singkat dan hangat sudah cukup.` },
      to: '/app/guardian/alerts',
    })
  if (trend === 'declining' || heavyShare >= 0.35)
    suggestions.push({
      icon: MessageCircleHeart,
      text: {
        en: `${Math.round(heavyShare * 100)}% of shared check-ins in four weeks were heavy. Plan a gentle check-in.`,
        id: `${Math.round(heavyShare * 100)}% check-in yang dibagikan dalam empat minggu terasa berat. Rencanakan sapaan yang lembut.`,
      },
      slot: 'gentle-check-in',
    })
  if (trend === 'improving')
    suggestions.push({
      icon: PartyPopper,
      text: { en: `${name} is having lighter days. Name one specific thing you noticed.`, id: `${name} sedang melewati hari-hari yang lebih ringan. Sebutkan satu hal spesifik yang kamu perhatikan.` },
      slot: 'celebrate',
    })
  if (considering)
    suggestions.push({
      icon: Stethoscope,
      text: { en: `${name} is considering professional support. Offer practical help, at their pace.`, id: `${name} sedang menimbang bantuan profesional. Tawarkan bantuan praktis, sesuai kecepatannya.` },
      slot: 'professional-help',
    })
  if (missed)
    suggestions.push({
      icon: Timer,
      text: { en: `${missed} alert${missed > 1 ? 's' : ''} expired this month. Turn on notifications and review how to respond.`, id: `${missed} peringatan kedaluwarsa bulan ini. Aktifkan notifikasi dan pelajari cara merespons.` },
      slot: 'safety-alert',
    })
  suggestions.push({
    icon: HeartHandshake,
    text: { en: 'Listening without fixing is the most helpful skill you can practise.', id: 'Mendengar tanpa langsung memberi solusi adalah keterampilan paling membantu untuk dilatih.' },
    slot: 'listening',
  })

  return (
    <div className="space-y-5">
      {open.map((a) => (
        <AlertCard
          key={a.id}
          tone="urgent"
          icon={reasonMeta[a.reason].icon}
          title={`${t(reasonMeta[a.reason].title(name))} · ${relative(a.created_at, now)}`}
          action={
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="danger" onClick={() => setReach({ alertId: a.id })}>
                <Send className="h-4 w-4" aria-hidden="true" />
                {t('Reach out', 'Sapa sekarang')}
              </Button>
              <ButtonLink to="/app/guardian/alerts" size="sm" variant="secondary">
                {t('Open alert', 'Buka peringatan')}
              </ButtonLink>
            </div>
          }
        >
          {t(reasonMeta[a.reason].detail)}
        </AlertCard>
      ))}

      {/* Row 1: status hero + mood balance */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card padding="lg" className={cn('relative overflow-hidden bg-gradient-to-br', status.tone)}>
          <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-surface/60 blur-3xl" />
          <LumifyBear pose="love" className="pointer-events-none absolute -bottom-3 right-3 hidden w-28 opacity-95 sm:block lg:w-32" />
          <div className="relative flex items-center gap-3">
            <Avatar size="lg" initials={initials(name)} tone="apricot" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('You support', 'Kamu mendampingi')}</p>
              <p className="truncate text-lg font-semibold text-brown-dark">{name}</p>
            </div>
          </div>
          <div className="relative mt-6 sm:pr-32">
            <h2 className="font-serif text-[26px] leading-tight text-brown-dark sm:text-[30px]">{t(status.title)}</h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-secondary">{t(status.body)}</p>
            <RemoteState remote={pulse} />
            {pulse.value ? (
              <p className="mt-3 text-xs text-ink-muted">
                {t(
                  `${pulse.value.check_in_count} shared check-ins · two complete weeks`,
                  `${pulse.value.check_in_count} check-in dibagikan · dua minggu penuh`,
                )}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button type="button" onClick={() => setReach({ initial: t(messages[0]).replace('{name}', name) })}>
                <MessageCircleHeart className="h-4 w-4" aria-hidden="true" />
                {t('Send a warm message', 'Kirim pesan hangat')}
              </Button>
              <ButtonLink to="/app/guardian/coach" variant="secondary">
                <BookOpenText className="h-4 w-4" aria-hidden="true" />
                {t('Parent Coach', 'Panduan Pendamping')}
              </ButtonLink>
            </div>
          </div>
        </Card>

        <Card padding="lg">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Mood balance · 4 weeks', 'Keseimbangan mood · 4 minggu')}
          </p>
          {!can('mood_trend') ? (
            <p className="mt-4 text-sm text-ink-secondary">{t('Mood trends have not been shared.', 'Tren mood belum dibagikan.')}</p>
          ) : (
            <>
              <RemoteState remote={trends} />
              {trends.value ? <BalanceView weeks={weeks} total={total} lang={lang} /> : null}
            </>
          )}
        </Card>
      </div>

      {/* Row 2: key numbers */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon={CalendarCheck}
          label={t('Shared check-ins', 'Check-in dibagikan')}
          value={pulse.value ? String(pulse.value.check_in_count) : '—'}
          hint={t('Two complete weeks', 'Dua minggu penuh')}
        />
        <StatCard
          icon={TrendingUp}
          label={t('Overall trend', 'Tren keseluruhan')}
          value={pulse.value ? words(pulse.value.trend) : t('Not shared', 'Tidak dibagikan')}
          hint={t('Compared with the week before', 'Dibanding minggu sebelumnya')}
          trend={
            trend === 'improving'
              ? { label: t('Lighter days', 'Hari lebih ringan'), direction: 'up' }
              : trend === 'declining'
                ? { label: t('Heavier days', 'Hari lebih berat'), direction: 'down' }
                : undefined
          }
        />
        <StatCard
          icon={BellRing}
          label={t('Alerts · 30 days', 'Peringatan · 30 hari')}
          value={can('safety_alerts') ? String(month.length) : '—'}
          hint={
            can('safety_alerts')
              ? t(`${answered.length} answered · ${open.length} open`, `${answered.length} direspons · ${open.length} terbuka`)
              : t('Not shared', 'Tidak dibagikan')
          }
        />
        <StatCard
          icon={Timer}
          label={t('Typical response', 'Waktu respons')}
          value={typical ? duration(typical) : '—'}
          hint={t('Median time to acknowledge', 'Median waktu hingga ditandai')}
        />
      </div>

      {/* Row 3: trend chart + suggestions */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card padding="lg">
          <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Shared mood trend', 'Tren mood yang dibagikan')}</h2>
          <p className="mb-5 mt-1 text-sm text-ink-secondary">
            {t('Weekly counts of check-ins by mood. Individual entries and notes stay private.', 'Jumlah check-in per mood setiap minggu. Entri dan catatan pribadi tetap privat.')}
          </p>
          {can('mood_trend') ? (
            <>
              <RemoteState remote={trends} />
              {trends.value ? <TrendChart value={trends.value} /> : null}
            </>
          ) : (
            <p className="text-sm text-ink-secondary">{t('Mood trends have not been shared.', 'Tren mood belum dibagikan.')}</p>
          )}
        </Card>

        <Card padding="lg" className="relative overflow-hidden border-sage/25 bg-gradient-to-br from-sage-soft via-surface to-surface">
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sage/15 blur-3xl" />
          <div className="relative">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-sage-deep">
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Suggested for this week', 'Saran minggu ini')}
            </p>
            <h2 className="mt-2 font-serif text-[24px] leading-tight text-brown-dark">{t(`How to support ${name}`, `Cara mendukung ${name}`)}</h2>
            <ul className="mt-4 space-y-2.5">
              {suggestions.slice(0, 3).map((s) => (
                <li key={s.text.en} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-card">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-brown">
                    <s.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-relaxed text-ink-secondary">{t(s.text)}</p>
                    <Link
                      to={s.slot ? `/app/guardian/coach/${guideId(s.slot, lang)}` : (s.to ?? '/app/guardian/coach')}
                      className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-apricot-700 hover:underline"
                    >
                      {s.slot ? t('Open the guide', 'Buka panduan') : t('Respond now', 'Respons sekarang')}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-muted">{t('Based only on what is shared with you. Never a diagnosis.', 'Hanya berdasarkan data yang dibagikan. Bukan diagnosis.')}</p>
          </div>
        </Card>
      </div>

      {/* Row 4: weekly plan + conversation starter */}
      <div className="grid items-start gap-5 lg:grid-cols-2 lg:items-stretch">
        <SupportPlan subjectId={subject.id} name={name} />
        <StarterCard name={name} onUse={(text) => setReach({ initial: text })} />
      </div>

      {/* Row 5: safety connection */}
      <SafetyConnection connection={connection} subject={subject} />

      {/* Row 6: privacy */}
      <PrivacyExplainer name={name} />

      <ReachOutDialog open={!!reach} onClose={() => setReach(null)} name={name} alertId={reach?.alertId} initial={reach?.initial} />
    </div>
  )
}

/* -------------------------------------------------------------------------- */

const balanceColors = {
  heavy: moodByValue.low.color,
  neutral: moodByValue.neutral.color,
  good: moodByValue.good.color,
}

function BalanceView({ weeks, total, lang }: { weeks: { start: string; balance: Balance | null }[]; total: Balance; lang: 'en' | 'id' }) {
  const { t } = useLang()
  const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0)
  const parts = [
    { key: 'good' as const, label: t('Lighter', 'Ringan'), value: total.good },
    { key: 'neutral' as const, label: t('Okay', 'Biasa'), value: total.neutral },
    { key: 'heavy' as const, label: t('Heavy', 'Berat'), value: total.heavy },
  ]
  if (!total.total)
    return <p className="mt-4 text-sm text-ink-secondary">{t('Not enough shared check-ins yet.', 'Check-in yang dibagikan belum cukup.')}</p>
  return (
    <div className="mt-4 space-y-5">
      <div>
        <p className="font-serif text-[34px] leading-none text-brown-dark">
          {pct(total.good, total.total)}%
          <span className="ml-2 align-middle font-sans text-sm font-medium text-ink-secondary">{t('lighter days', 'hari ringan')}</span>
        </p>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={parts.map((p) => `${p.label} ${pct(p.value, total.total)}%`).join(', ')}>
          {parts.map((p) => (
            <span key={p.key} style={{ width: `${pct(p.value, total.total)}%`, background: balanceColors[p.key] }} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink-secondary">
          {parts.map((p) => (
            <span key={p.key} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: balanceColors[p.key] }} />
              {p.label} · {p.value}
            </span>
          ))}
        </div>
      </div>
      <ul className="space-y-2.5">
        {weeks.map((w) => (
          <li key={w.start} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 text-xs">
            <span className="text-ink-muted">
              {new Date(`${w.start}T00:00:00`).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })}
            </span>
            {w.balance && w.balance.total ? (
              <span className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                {parts.map((p) => (
                  <span key={p.key} style={{ width: `${pct(w.balance![p.key], w.balance!.total)}%`, background: balanceColors[p.key] }} />
                ))}
              </span>
            ) : (
              <span className="text-ink-faint">{t('Not enough data', 'Data belum cukup')}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

interface PlanState {
  week: string
  done: string[]
}

function SupportPlan({ subjectId, name }: { subjectId: string; name: string }) {
  const { t } = useLang()
  const key = `lumify.guardian.plan.${subjectId}`
  const [plan, setPlan] = useState<PlanState>(() => {
    const saved = readStorage<PlanState | null>(key, null)
    return saved && saved.week === weekKey() ? saved : { week: weekKey(), done: [] }
  })
  const toggle = (id: string) => {
    const done = plan.done.includes(id) ? plan.done.filter((d) => d !== id) : [...plan.done, id]
    const next = { week: weekKey(), done }
    setPlan(next)
    writeStorage(key, next)
  }
  const count = plan.done.length
  return (
    <Card padding="lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Weekly support plan', 'Rencana dukungan mingguan')}
          </p>
          <h2 className="mt-2 text-[17px] font-semibold tracking-headline text-brown-dark">{t(`Small things for ${name}`, `Hal kecil untuk ${name}`)}</h2>
        </div>
        <Badge tone={count >= 4 ? 'sage' : 'cream'}>
          {count}/{supportActions.length}
        </Badge>
      </div>
      <Progress value={count} max={supportActions.length} tone="sage" className="mt-4" />
      <ul className="mt-4 space-y-2">
        {supportActions.map((a) => {
          const done = plan.done.includes(a.id)
          return (
            <li key={a.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={done}
                onClick={() => toggle(a.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-all duration-200 ease-lumify',
                  done ? 'border-sage/30 bg-sage-soft/60' : 'border-line bg-surface hover:border-apricot-300',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                    done ? 'border-sage bg-sage text-white' : 'border-line-strong bg-surface',
                  )}
                  aria-hidden="true"
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <span className="min-w-0">
                  <span className={cn('block text-sm font-medium', done ? 'text-sage-deep' : 'text-brown-dark')}>{t(a.label)}</span>
                  <span className="block text-xs text-ink-muted">{t(a.hint)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-ink-muted">
        {count >= supportActions.length
          ? t('Every step done this week. Thank you for showing up.', 'Semua langkah selesai minggu ini. Terima kasih sudah hadir.')
          : t('Starts fresh every Monday. Saved on this device only.', 'Dimulai ulang setiap Senin. Hanya tersimpan di perangkat ini.')}
      </p>
    </Card>
  )
}

function StarterCard({ name, onUse }: { name: string; onUse: (text: string) => void }) {
  const { t } = useLang()
  const [day] = useState(() => Math.floor(Date.now() / DAY))
  const [offset, setOffset] = useState(0)
  const [copied, setCopied] = useState(false)
  const starter = t(starters[(day + offset) % starters.length])
  return (
    <Card padding="lg" className="relative flex flex-col overflow-hidden border-apricot-200/70 bg-gradient-to-br from-apricot-100 via-apricot-50 to-custard-soft">
      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-surface/60 blur-3xl" />
      <div className="relative flex flex-1 flex-col">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-apricot-800">
          <MessageCircleHeart className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Conversation starter of the day', 'Pembuka obrolan hari ini')}
        </p>
        <blockquote className="mt-4 rounded-[22px] bg-surface p-5 font-serif text-[22px] leading-snug text-brown-dark shadow-soft" aria-live="polite">
          “{starter}”
        </blockquote>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => onUse(starter)}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {t(`Send to ${name}`, `Kirim ke ${name}`)}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => void navigator.clipboard?.writeText(starter).then(() => setCopied(true))}
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? t('Copied', 'Tersalin') : t('Copy', 'Salin')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setOffset((o) => o + 1)
              setCopied(false)
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('Another one', 'Yang lain')}
          </Button>
        </div>
        <p className="mb-2 mt-5 text-xs font-semibold text-brown-dark">{t('Quick warm messages', 'Pesan hangat cepat')}</p>
        <div className="flex flex-wrap gap-2">
          {messages.slice(1).map((m) => {
            const text = t(m).replace('{name}', name)
            return (
              <button
                key={m.en}
                type="button"
                onClick={() => onUse(text)}
                className="rounded-2xl border border-apricot-200 bg-surface/80 px-3 py-2 text-left text-xs leading-snug text-ink-secondary transition hover:-translate-y-px hover:border-apricot-300 hover:text-brown-dark"
              >
                {text}
              </button>
            )
          })}
        </div>

        {/* Fills the space left beside the taller weekly plan on wide screens */}
        <div className="mt-auto hidden items-end gap-3 pt-6 lg:flex">
          <LumifyBear pose="wave" scale={0.4} className="shrink-0" />
          <p className="mb-3 rounded-2xl rounded-bl-md bg-surface/85 px-4 py-3 text-sm leading-relaxed text-ink-secondary shadow-soft">
            <span className="font-semibold text-brown-dark">{t('No perfect words needed.', 'Tidak perlu kata-kata sempurna.')}</span>{' '}
            {t(`A short "thinking of you" means more to ${name} than a long talk at the wrong time.`, `"Lagi kepikiran kamu" yang singkat lebih berarti buat ${name} daripada obrolan panjang di waktu yang kurang tepat.`)}
          </p>
        </div>
      </div>
    </Card>
  )
}

/* -------------------------------------------------------------------------- */

const referralSteps = ['considering', 'contacted', 'appointment_reported', 'closed'] as const

function SafetyConnection({ connection, subject }: { connection: ReturnType<typeof useRemote<ConnectionStatus>>; subject: Subject }) {
  const { t } = useLang()
  const value = connection.value
  const shared = (scope: Subject['scopes'][number]) => subject.scopes.includes(scope)
  return (
    <Card padding="lg">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Safety net', 'Jaring pengaman')}</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {t(`The plan and people ${subject.display_name} relies on when things get hard.`, `Rencana dan orang-orang yang diandalkan ${subject.display_name} saat keadaan sulit.`)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {subject.scopes.map((scope) => (
            <Badge key={scope} tone="sage">
              {words(scope)}
            </Badge>
          ))}
        </div>
      </div>
      <RemoteState remote={connection} />
      {value ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="rounded-3xl border border-line bg-cream/40 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
              <ClipboardList className="h-4 w-4 text-apricot-700" aria-hidden="true" />
              {t('Safety plan', 'Rencana keselamatan')}
            </h3>
            {value.plan?.steps.length ? (
              <ol className="mt-3 space-y-2">
                {value.plan.steps.map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-ink">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-apricot-100 text-[11px] font-semibold text-apricot-800">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-ink-secondary">{shared('safety_plan') ? t('No steps written yet.', 'Belum ada langkah.') : t('Not shared.', 'Tidak dibagikan.')}</p>
            )}
          </section>
          <section className="rounded-3xl border border-line bg-surface p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
              <Users className="h-4 w-4 text-apricot-700" aria-hidden="true" />
              {t('Circle of Trust', 'Lingkar Kepercayaan')}
            </h3>
            {value.contacts.length ? (
              <ul className="mt-3 space-y-2">
                {value.contacts.map((c, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <Avatar size="sm" initials={initials(c.display_name)} tone={c.relationship === 'friend' ? 'apricot' : 'brown'} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-brown-dark">{c.display_name}</span>
                      <span className="block text-xs text-ink-muted">{words(c.relationship)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-secondary">{t('Not shared.', 'Tidak dibagikan.')}</p>
            )}
          </section>
          <section className="rounded-3xl border border-line bg-surface p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
              <Route className="h-4 w-4 text-apricot-700" aria-hidden="true" />
              {t('Steps toward care', 'Langkah menuju bantuan')}
            </h3>
            {value.referrals.length ? (
              <ul className="mt-3 space-y-4">
                {value.referrals.map((r, i) => {
                  const at = referralSteps.indexOf(r.state)
                  return (
                    <li key={i}>
                      <p className="text-sm font-medium text-brown-dark">{r.resource_name}</p>
                      <div className="mt-2 flex gap-1" aria-hidden="true">
                        {referralSteps.map((s, j) => (
                          <span key={s} className={cn('h-1.5 flex-1 rounded-full', j <= at ? 'bg-sage' : 'bg-muted-deep')} />
                        ))}
                      </div>
                      <p className="mt-1.5 text-xs text-ink-muted">{words(r.state)}</p>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-secondary">{shared('referral_status') ? t('No referrals yet.', 'Belum ada rujukan.') : t('Not shared.', 'Tidak dibagikan.')}</p>
            )}
          </section>
        </div>
      ) : !connection.loading && !connection.error ? (
        <p className="text-sm text-ink-secondary">{t('No safety information has been shared.', 'Belum ada informasi keselamatan yang dibagikan.')}</p>
      ) : null}
    </Card>
  )
}

function PrivacyExplainer({ name }: { name: string }) {
  const { t } = useLang()
  const see: Text[] = [
    { en: 'Weekly mood counts and the overall trend', id: 'Jumlah mood mingguan dan tren keseluruhan' },
    { en: 'Safety alerts when they ask for support', id: 'Peringatan keamanan saat ia meminta dukungan' },
    { en: 'Their safety plan, trusted contacts and care steps', id: 'Rencana keselamatan, kontak terpercaya, dan langkah bantuannya' },
  ]
  const hidden: Text[] = [
    { en: 'Conversations with Lumify', id: 'Percakapan dengan Lumify' },
    { en: 'Journal entries and notes', id: 'Isi jurnal dan catatan' },
    { en: 'Wellbeing check answers and scores', id: 'Jawaban dan skor cek kesejahteraan' },
  ]
  return (
    <Card padding="lg" className="border-sage/25 bg-sage-soft/40">
      <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Privacy, by design', 'Privasi sejak awal')}</h2>
      <p className="mt-1 text-sm text-ink-secondary">
        {t(`${name} chooses each permission and can change it any time. Trust grows when privacy is respected.`, `${name} memilih setiap izin dan bisa mengubahnya kapan saja. Kepercayaan tumbuh saat privasi dihormati.`)}
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 text-sm font-semibold text-sage-deep">
            <Eye className="h-4 w-4" aria-hidden="true" />
            {t('What you can see', 'Yang bisa kamu lihat')}
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm text-ink-secondary">
            {see.map((s) => (
              <li key={s.en} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                {t(s)}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
            <EyeOff className="h-4 w-4" aria-hidden="true" />
            {t('What stays private', 'Yang tetap privat')}
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm text-ink-secondary">
            {hidden.map((s) => (
              <li key={s.en} className="flex gap-2">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brown-400" aria-hidden="true" />
                {t(s)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  )
}
