import { CalendarCheck, ShieldCheck, TrendingUp, Users } from 'lucide-react'
import { StatCard, PrivacyNote } from '../../components/ui/Feedback'
import { TrendChart } from './TrendChart'
import { completeWeeks } from '../../api/dates'
import { useState } from 'react'
import type { Subject, Pulse, Trends, ConnectionStatus } from '../../api/schema'
import { Screen, Panel, Field, RemoteState } from './shared'
import { inputClass, useRemote, words } from './state'
import { LinksPanel } from './Connections'
import { useLang } from '../../i18n'

export function GuardianPage() {
  const subjects = useRemote<Subject[]>('/v1/guardian/subjects', true)
  const [id, setId] = useState('')
  const selected =
    subjects.value?.find((s) => s.id === id) ?? subjects.value?.[0]
  const { t } = useLang()
  return (
    <Screen
      title={t('Supporting someone', 'Mendampingi seseorang')}
      description={t(
        'You see only the information this person has given you permission to view.',
        'Kamu hanya melihat informasi yang diizinkan oleh orang ini.',
      )}
    >
      <Panel>
        <RemoteState remote={subjects} empty={!subjects.value?.length} />
        {subjects.value?.length ? (
          <Field label={t('Person you support', 'Orang yang kamu dampingi')}>
            <select
              className={inputClass}
              value={selected?.id ?? ''}
              onChange={(e) => setId(e.target.value)}
            >
              {subjects.value.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.display_name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
      </Panel>
      {selected && <SubjectView key={selected.id} subject={selected} />}
      <LinksPanel />
    </Screen>
  )
}
function SubjectView({ subject }: { subject: Subject }) {
  const { locale } = useLang()
  const shortDate = (v: string) =>
    new Date(`${v.slice(0, 10)}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
  const base = `/v1/guardian/subjects/${subject.id}`
  const pulse = useRemote<Pulse>(
    subject.scopes.includes('wellbeing_pulse')
      ? `${base}/pulse?${completeWeeks(2)}`
      : null,
  )
  const trends = useRemote<Trends>(
    subject.scopes.includes('mood_trend')
      ? `${base}/trends?${completeWeeks(4)}`
      : null,
  )
  const connection = useRemote<ConnectionStatus>(
    subject.scopes.some((s) =>
      ['trusted_contacts', 'safety_plan', 'referral_status'].includes(s),
    )
      ? `${base}/connection-status`
      : null,
  )
  const { t } = useLang()
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon={CalendarCheck}
          label={t('Shared check-ins', 'Check-in yang dibagikan')}
          value={pulse.value ? String(pulse.value.check_in_count) : '—'}
          hint={t('Two completed weeks', 'Dua minggu terakhir')}
        />
        <StatCard
          icon={TrendingUp}
          label={t('Overall trend', 'Tren keseluruhan')}
          value={pulse.value ? words(pulse.value.trend) : t('Not shared', 'Tidak dibagikan')}
          hint={t('A shared summary only', 'Hanya ringkasan yang dibagikan')}
        />
        <StatCard
          icon={ShieldCheck}
          label={t('Sharing permissions', 'Izin berbagi')}
          value={String(subject.scopes.length)}
          hint={t('Chosen by the person you support', 'Dipilih oleh orang yang kamu dampingi')}
        />
        <StatCard
          icon={Users}
          label={t('Shared contacts', 'Kontak yang dibagikan')}
          value={
            connection.value ? String(connection.value.contacts.length) : '—'
          }
          hint={t('Only contacts you may view', 'Hanya kontak yang boleh kamu lihat')}
        />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Panel>
          <h2 className="text-[17px] font-semibold text-brown-dark">
            {t('Wellbeing of', 'Kesejahteraan')} {subject.display_name}
          </h2>
          {subject.scopes.includes('wellbeing_pulse') ? (
            <>
              <RemoteState remote={pulse} />
              {pulse.value && (
                <>
                  <p className="text-sm text-brown-dark">
                    {pulse.value.check_in_count} {t('check-ins', 'check-in')} · {words(pulse.value.trend)}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {shortDate(pulse.value.period_start)} – {shortDate(pulse.value.period_end)}
                  </p>
                </>
              )}
            </>
          ) : (
            <p className="text-sm text-ink-secondary">{t('Wellbeing pulse has not been shared.', 'Denyut kesejahteraan belum dibagikan.')}</p>
          )}
        </Panel>
        <Panel>
          <h2 className="text-[17px] font-semibold text-brown-dark">{t('Shared mood trends', 'Tren mood yang dibagikan')}</h2>
          {subject.scopes.includes('mood_trend') ? (
            <>
              <RemoteState remote={trends} />
              {trends.value && <TrendChart value={trends.value} />}
            </>
          ) : (
            <p className="text-sm text-ink-secondary">{t('Mood trends have not been shared.', 'Tren mood belum dibagikan.')}</p>
          )}
        </Panel>
      </div>
      <PrivacyNote>
        {t('Private conversations remain private. Only approved summaries are shared.', 'Percakapan pribadi tetap pribadi. Hanya ringkasan yang disetujui yang dibagikan.')}
      </PrivacyNote>
      <Panel>
        <h2 className="text-[17px] font-semibold text-brown-dark">{t('Safety connection', 'Koneksi keselamatan')}</h2>
        <RemoteState remote={connection} />
        {connection.value ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {connection.value.visible_scopes.map((scope) => (
                <span key={scope} className="rounded-full bg-sage-soft px-2.5 py-1 text-xs font-medium text-sage-deep">
                  {words(scope)}
                </span>
              ))}
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Trusted contacts', 'Kontak terpercaya')}</h3>
                {connection.value.contacts.length ? (
                  <ul className="mt-2 space-y-1.5">
                    {connection.value.contacts.map((c, i) => (
                      <li key={i} className="rounded-xl bg-cream/70 px-3 py-2 text-sm">
                        <span className="font-medium text-brown-dark">{c.display_name}</span>
                        <span className="text-ink-secondary"> · {words(c.relationship)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-ink-secondary">{t('Not shared.', 'Tidak dibagikan.')}</p>
                )}
              </section>
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Safety plan', 'Rencana keselamatan')}</h3>
                {connection.value.plan?.steps.length ? (
                  <ol className="mt-2 space-y-1.5">
                    {connection.value.plan.steps.map((step, i) => (
                      <li key={i} className="flex gap-2 text-sm text-ink">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-apricot-50 text-[11px] font-semibold text-apricot-800">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-ink-secondary">{t('Not shared.', 'Tidak dibagikan.')}</p>
                )}
              </section>
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Steps toward care', 'Langkah menuju bantuan')}</h3>
                {connection.value.referrals.length ? (
                  <ul className="mt-2 space-y-1.5">
                    {connection.value.referrals.map((r, i) => (
                      <li key={i} className="rounded-xl bg-cream/70 px-3 py-2 text-sm">
                        <span className="block font-medium text-brown-dark">{r.resource_name}</span>
                        <span className="text-xs text-ink-secondary">{words(r.state)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-ink-secondary">{t('Not shared.', 'Tidak dibagikan.')}</p>
                )}
              </section>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-secondary">{t('No connection information is available.', 'Belum ada informasi koneksi.')}</p>
        )}
      </Panel>
    </>
  )
}
