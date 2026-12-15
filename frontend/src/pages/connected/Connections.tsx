import { useState } from 'react'
import { api } from '../../api/client'
import type {
  Contact,
  Link,
  Grant,
  Invite,
  Policy,
  SupportRequest,
  SupportResource,
  Referral,
  Alert,
  ReachOut,
} from '../../api/schema'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../../components/ui/Button'
import { Screen, Panel, Field, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, date, words } from './state'
import { isValidPhone, normalizePhone, phoneHint } from '../../lib/format'
import { useLang } from '../../i18n'

export function CirclePage() {
  const contacts = useRemote<Contact[]>('/v1/trusted-contacts', true)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [relationship, setRelationship] =
    useState<Contact['relationship']>('friend')
  const action = useAction()
  const { t } = useLang()
  return (
    <Screen
      title={t('Circle of Trust', 'Lingkar Kepercayaan')}
      description={t(
        'The people you would reach out to on a hard day. Adding a contact does not grant access or send an alert.',
        'Orang-orang yang akan kamu hubungi di hari yang berat. Menambahkan kontak tidak memberi akses atau mengirim peringatan.',
      )}
    >
      <Panel>
        <h2 className="text-[17px] font-semibold text-brown-dark">{t('Add a contact', 'Tambah kontak')}</h2>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            void action.run(async () => {
              const normalized = normalizePhone(phone)
              setPhone(normalized)
              if (normalized && !isValidPhone(normalized))
                throw new Error(phoneHint())
              await api('/v1/trusted-contacts', {
                method: 'POST',
                body: {
                  display_name: name,
                  phone: normalized || null,
                  relationship,
                },
              })
              setName('')
              setPhone('')
              contacts.reload()
            })
          }}
        >
          <Field label={t('Name', 'Nama')}>
            <input
              className={inputClass}
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label={t('Phone (optional, with country code)', 'Telepon (opsional, dengan kode negara)')}>
            <input
              className={inputClass}
              type="tel"
              placeholder="+6281297894752"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={(e) => setPhone(normalizePhone(e.target.value))}
            />
          </Field>
          <Field label={t('Relationship', 'Hubungan')}>
            <select
              className={inputClass}
              value={relationship}
              onChange={(e) =>
                setRelationship(e.target.value as typeof relationship)
              }
            >
              {['friend', 'family', 'guardian', 'other'].map((r) => (
                <option key={r} value={r}>
                  {words(r)}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" loading={action.busy}>
            {t('Add contact', 'Tambah kontak')}
          </Button>
          <Feedback {...action} />
        </form>
      </Panel>
      <RemoteState remote={contacts} empty={!contacts.value?.length} />
      {contacts.value?.map((c) => (
        <ContactCard
          key={`${c.id}:${c.version}`}
          contact={c}
          reload={contacts.reload}
        />
      ))}
      <LinksPanel />
      <SupportRequestsPanel />
    </Screen>
  )
}
function ContactCard({
  contact,
  reload,
}: {
  contact: Contact
  reload: () => void
}) {
  const action = useAction()
  const [name, setName] = useState(contact.display_name)
  const [phone, setPhone] = useState(contact.phone ?? '')
  const [invite, setInvite] = useState<Invite | null>(null)
  const [kind, setKind] = useState<'trusted' | 'guardian'>('trusted')
  const { t } = useLang()
  return (
    <Panel>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(async () => {
            const normalized = normalizePhone(phone)
            setPhone(normalized)
            if (normalized && !isValidPhone(normalized))
              throw new Error(phoneHint())
            await api(`/v1/trusted-contacts/${contact.id}`, {
              method: 'PATCH',
              body: {
                display_name: name,
                phone: normalized || null,
                version: contact.version,
              },
            })
            reload()
          })
        }}
      >
        <Field label={t('Contact name', 'Nama kontak')}>
          <input
            className={inputClass}
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label={t('Phone', 'Telepon')}>
          <input
            className={inputClass}
            type="tel"
            placeholder="+6281297894752"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={(e) => setPhone(normalizePhone(e.target.value))}
          />
        </Field>
        <p className="text-sm text-ink-secondary">
          {words(contact.relationship)} · {words(contact.status)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={action.busy}>
            {t('Save contact', 'Simpan kontak')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={action.busy}
            onClick={() => {
              if (window.confirm(t('Delete this contact and revoke its links?', 'Hapus kontak ini dan cabut koneksinya?')))
                void action.run(async () => {
                  await api(`/v1/trusted-contacts/${contact.id}`, {
                    method: 'DELETE',
                  })
                  reload()
                }, t('Deleted.', 'Terhapus.'))
            }}
          >
            {t('Delete', 'Hapus')}
          </Button>
        </div>
      </form>
      <Field label={t('Invite as', 'Undang sebagai')}>
        <select
          className={inputClass}
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
        >
          <option value="trusted">{t('Trusted contact', 'Kontak terpercaya')}</option>
          <option value="guardian">{t('Guardian', 'Pendamping')}</option>
        </select>
      </Field>
      <Button
        type="button"
        variant="secondary"
        disabled={action.busy}
        onClick={() =>
          void action.run(async () => {
            setInvite(
              await api<Invite>('/v1/invites', {
                method: 'POST',
                body: { contact_id: contact.id, kind },
              }),
            )
          }, t('Invitation created. Share the code privately.', 'Undangan dibuat. Bagikan kodenya secara pribadi.'))
        }
      >
        {t('Create invitation', 'Buat undangan')}
      </Button>
      {invite && (
        <div>
          <p className="text-sm text-ink-secondary">{t('Invitation code · expires', 'Kode undangan · berlaku sampai')} {date(invite.expires_at)}</p>
          <code className="block break-all rounded-xl bg-background p-3">
            {invite.code}
          </code>
        </div>
      )}
      {contact.status === 'active' && (
        <Button
          type="button"
          variant="secondary"
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              await api('/v1/support-requests', {
                method: 'POST',
                body: { contact_id: contact.id, reason: 'user_request' },
              })
            }, t('Request created. Review and confirm it in Support requests below.', 'Permintaan dibuat. Tinjau dan konfirmasi di bagian Permintaan dukungan di bawah.'))
          }
        >
          {t('Prepare support request', 'Siapkan permintaan dukungan')}
        </Button>
      )}
      <Feedback {...action} />
    </Panel>
  )
}
export function LinksPanel() {
  const { profile } = useAuth()
  const links = useRemote<Link[]>('/v1/links', true)
  const grants = useRemote<Grant[]>('/v1/grants', true)
  const action = useAction()
  const [code, setCode] = useState('')
  const [scope, setScope] = useState<Grant['scope']>('wellbeing_pulse')
  const { t } = useLang()
  return (
    <Panel>
      <h2 className="text-[17px] font-semibold text-brown-dark">{t('Connections and sharing', 'Koneksi dan berbagi')}</h2>
      <p className="text-sm text-ink-secondary">
        {t(
          'Accept an invitation, then wait for the owner to approve the link. The owner selects each sharing permission.',
          'Terima undangan, lalu tunggu pemilik menyetujui koneksinya. Pemilik memilih setiap izin berbagi.',
        )}
      </p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(async () => {
            await api('/v1/invites/accept', { method: 'POST', body: { code } })
            setCode('')
            links.reload()
          })
        }}
      >
        <Field label={t('Invitation code', 'Kode undangan')}>
          <input
            className={inputClass}
            required
            minLength={32}
            maxLength={512}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={action.busy}>
          {t('Accept invitation', 'Terima undangan')}
        </Button>
      </form>
      <Feedback {...action} />
      <RemoteState remote={links} empty={!links.value?.length} />
      <RemoteState remote={grants} />
      {links.value?.map((link) => (
        <div key={link.id} className="space-y-3 border-t border-line pt-4">
          <h3 className="font-semibold text-brown-dark">
            {link.subject_display_name} → {link.recipient_display_name}
          </h3>
          <p className="text-sm text-ink-secondary">
            {words(link.kind)} · {words(link.status)}
          </p>
          {link.subject_id === profile?.id && link.status === 'accepted' && (
            <Button
              type="button"
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await api(`/v1/links/${link.id}/approve`, {
                    method: 'POST',
                    body: { version: link.version },
                  })
                  links.reload()
                })
              }
            >
              {t('Approve connection', 'Setujui koneksi')}
            </Button>
          )}
          {link.subject_id === profile?.id && link.status === 'active' && (
            <>
              <Field label={t('Permission to share', 'Izin berbagi')}>
                <select
                  className={inputClass}
                  value={scope}
                  onChange={(e) => setScope(e.target.value as typeof scope)}
                >
                  {[
                    'wellbeing_pulse',
                    'mood_trend',
                    'safety_alerts',
                    'trusted_contacts',
                    'safety_plan',
                    'referral_status',
                  ].map((s) => (
                    <option key={s} value={s}>
                      {words(s)}
                    </option>
                  ))}
                </select>
              </Field>
              <Button
                type="button"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    const policy = await api<Policy>('/v1/policy')
                    await api('/v1/grants', {
                      method: 'POST',
                      body: {
                        link_id: link.id,
                        scope,
                        policy_version: policy.version,
                      },
                    })
                    grants.reload()
                  })
                }
              >
                {t('Grant selected permission', 'Berikan izin yang dipilih')}
              </Button>
            </>
          )}
          {grants.value
            ?.filter((g) => g.link_id === link.id && !g.revoked_at)
            .map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-brown-dark">{words(g.scope)}</span>
                {link.subject_id === profile?.id && (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(async () => {
                        await api(`/v1/grants/${g.id}`, { method: 'DELETE' })
                        grants.reload()
                      }, t('Permission revoked.', 'Izin dicabut.'))
                    }
                  >
                    {t('Revoke permission', 'Cabut izin')}
                  </Button>
                )}
              </div>
            ))}
          {link.status !== 'revoked' && (
            <Button
              type="button"
              variant="ghost"
              disabled={action.busy}
              onClick={() => {
                if (
                  window.confirm(t('Revoke this connection and all its permissions?', 'Cabut koneksi ini beserta semua izinnya?'))
                )
                  void action.run(async () => {
                    await api(`/v1/links/${link.id}`, { method: 'DELETE' })
                    links.reload()
                    grants.reload()
                  }, t('Connection revoked.', 'Koneksi dicabut.'))
              }}
            >
              {t('Revoke connection', 'Cabut koneksi')}
            </Button>
          )}
        </div>
      ))}
    </Panel>
  )
}
export function SupportRequestsPanel() {
  const remote = useRemote<SupportRequest[]>('/v1/support-requests', true)
  const action = useAction()
  const { t } = useLang()
  return (
    <Panel>
      <h2 className="text-[17px] font-semibold text-brown-dark">{t('Support requests', 'Permintaan dukungan')}</h2>
      <p className="text-sm text-ink-secondary">
        {t(
          'Provider acceptance does not mean that the recipient has read the request.',
          'Diterima penyedia tidak berarti penerima sudah membaca permintaannya.',
        )}
      </p>
      <Button type="button" variant="ghost" onClick={remote.reload}>
        {t('Refresh requests', 'Muat ulang permintaan')}
      </Button>
      <Feedback {...action} />
      <RemoteState remote={remote} empty={!remote.value?.length} />
      {remote.value?.map((r) => (
        <div key={r.id} className="space-y-3 border-t border-line py-3">
          <p className="text-sm text-brown-dark">
            {words(r.state)} · {date(r.created_at)}
          </p>
          <p className="text-xs text-ink-muted">{t('Expires', 'Berakhir')} {date(r.expires_at)}</p>
          {r.state === 'awaiting_permission' && (
            <Button
              type="button"
              disabled={action.busy}
              onClick={() => {
                if (
                  window.confirm(t('Send this support request to the selected contact?', 'Kirim permintaan dukungan ini ke kontak yang dipilih?'))
                )
                  void action.run(async () => {
                    await api(`/v1/support-requests/${r.id}/confirm`, {
                      method: 'POST',
                      body: { confirmed: 'yes', version: r.version },
                    })
                    remote.reload()
                  }, t('Request confirmed. Check its delivery state below.', 'Permintaan dikonfirmasi. Cek status pengirimannya di bawah.'))
              }}
            >
              {t('Confirm sending', 'Konfirmasi kirim')}
            </Button>
          )}
          {['awaiting_permission', 'queued'].includes(r.state) && (
            <Button
              type="button"
              variant="ghost"
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await api(`/v1/support-requests/${r.id}`, {
                    method: 'DELETE',
                  })
                  remote.reload()
                }, t('Cancelled.', 'Dibatalkan.'))
              }
            >
              {t('Cancel request', 'Batalkan permintaan')}
            </Button>
          )}
        </div>
      ))}
    </Panel>
  )
}
export function SupportPage() {
  const { t, locale } = useLang()
  const resources = useRemote<SupportResource[]>(`/v1/support-resources?locale=${locale}`, true)
  const referrals = useRemote<Referral[]>('/v1/referrals', true)
  const action = useAction()
  return (
    <Screen
      title={t('Professional support', 'Bantuan profesional')}
      description={t(
        'Reviewed services in Indonesia and your own contact records. Lumify does not book appointments.',
        'Layanan terverifikasi di Indonesia dan catatan kontakmu sendiri. Lumify tidak membuat janji temu.',
      )}
    >
      <Feedback {...action} />
      <RemoteState remote={resources} empty={!resources.value?.length} />
      {resources.value?.map((r) => (
        <Panel key={r.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-brown-dark">{r.name}</h2>
            <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-brown-700">{words(r.kind)}</span>
          </div>
          <p className="text-sm text-ink-secondary">
            {r.region} · {r.availability_text}
          </p>
          <a
            className="text-sm font-semibold text-apricot-700 underline underline-offset-4"
            href={r.access_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('Visit resource', 'Kunjungi layanan')}
          </a>
          {r.phone && (
            <a className="block underline" href={`tel:${r.phone}`}>
              {r.phone}
            </a>
          )}
          <Button
            type="button"
            variant="secondary"
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                await api('/v1/referrals', {
                  method: 'POST',
                  body: { resource_id: r.id },
                })
                referrals.reload()
              })
            }
          >
            {t('Add to my contact records', 'Tambahkan ke catatan kontakku')}
          </Button>
        </Panel>
      ))}
      <Panel>
        <h2 className="text-[17px] font-semibold text-brown-dark">{t('My contact records', 'Catatan kontakku')}</h2>
        <RemoteState remote={referrals} empty={!referrals.value?.length} />
        {referrals.value?.map((r) => (
          <div key={r.id} className="space-y-3 border-t border-line py-3">
            <p>
              {resources.value?.find((x) => x.id === r.resource_id)?.name ??
                t('Support resource', 'Layanan dukungan')}
            </p>
            <Field label={t('Status reported by you', 'Status menurutmu')}>
              <select
                className={inputClass}
                disabled={action.busy}
                value={r.state}
                onChange={(e) =>
                  void action.run(async () => {
                    await api(`/v1/referrals/${r.id}`, {
                      method: 'PATCH',
                      body: { state: e.target.value, version: r.version },
                    })
                    referrals.reload()
                  })
                }
              >
                {[
                  'considering',
                  'contacted',
                  'appointment_reported',
                  'closed',
                ].map((s) => (
                  <option key={s} value={s}>
                    {words(s)}
                  </option>
                ))}
              </select>
            </Field>
            <Button
              type="button"
              variant="ghost"
              disabled={action.busy}
              onClick={() => {
                if (window.confirm(t('Delete this contact record?', 'Hapus catatan kontak ini?')))
                  void action.run(async () => {
                    await api(`/v1/referrals/${r.id}`, { method: 'DELETE' })
                    referrals.reload()
                  }, t('Deleted.', 'Terhapus.'))
              }}
            >
              {t('Delete record', 'Hapus catatan')}
            </Button>
          </div>
        ))}
      </Panel>
    </Screen>
  )
}
export function AlertsPage() {
  const remote = useRemote<Alert[]>('/v1/alerts', true)
  const action = useAction()
  const [reach, setReach] = useState<ReachOut | null>(null)
  const { t } = useLang()
  return (
    <Screen
      title={t('Safety alerts', 'Peringatan keamanan')}
      description={t('Only alerts addressed to your account appear here.', 'Hanya peringatan untuk akunmu yang muncul di sini.')}
    >
      <Button type="button" variant="secondary" onClick={remote.reload}>
        {t('Refresh alerts', 'Muat ulang peringatan')}
      </Button>
      <Feedback {...action} />
      <RemoteState remote={remote} empty={!remote.value?.length} />
      {remote.value?.map((a) => (
        <Panel key={a.id}>
          <h2 className="text-[17px] font-semibold text-brown-dark">
            {t('Check in with', 'Sapa')} {a.subject_display_name}
          </h2>
          <p className="text-sm text-ink-secondary">
            {words(a.state)} · {date(a.created_at)}
          </p>
          <Button
            type="button"
            disabled={action.busy || a.state === 'acknowledged'}
            onClick={() =>
              void action.run(async () => {
                await api(`/v1/alerts/${a.id}/acknowledge`, { method: 'POST' })
                remote.reload()
              }, t('Acknowledged.', 'Sudah ditandai.'))
            }
          >
            {t('Acknowledge', 'Tandai sudah dibaca')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                setReach(await api<ReachOut>(`/v1/alerts/${a.id}/reach-out`))
              }, '')
            }
          >
            {t('Contact options', 'Pilihan kontak')}
          </Button>
        </Panel>
      ))}
      {reach && (
        <Panel>
          <h2 className="text-[17px] font-semibold text-brown-dark">{t('Reach out', 'Menyapa')}</h2>
          <p className="text-sm text-ink">{reach.message_template}</p>
          {reach.phone ? (
            <a className="underline" href={`tel:${reach.phone}`}>
              {t('Call', 'Telepon')} {reach.phone}
            </a>
          ) : (
            <p className="text-sm text-ink-secondary">{t('No phone number has been shared.', 'Belum ada nomor telepon yang dibagikan.')}</p>
          )}
        </Panel>
      )}
    </Screen>
  )
}
