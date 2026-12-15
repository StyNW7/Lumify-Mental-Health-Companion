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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.6fr]">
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
                    {pulse.value.period_start} – {pulse.value.period_end}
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
          <>
            <p className="text-sm text-brown-dark">
              {t('Shared', 'Dibagikan')}: {connection.value.visible_scopes.map(words).join(', ')}
            </p>
            {connection.value.contacts.map((c, i) => (
              <p key={i} className="text-sm text-ink">
                {c.display_name} · {words(c.relationship)}
              </p>
            ))}
            {connection.value.plan?.steps.map((s, i) => (
              <p key={i} className="text-sm text-ink">
                {i + 1}. {s}
              </p>
            ))}
            {connection.value.referrals.map((r, i) => (
              <p key={i} className="text-sm text-ink">
                {r.resource_name} · {words(r.state)}
              </p>
            ))}
          </>
        ) : (
          <p className="text-sm text-ink-secondary">{t('No connection information is available.', 'Belum ada informasi koneksi.')}</p>
        )}
      </Panel>
    </>
  )
}
