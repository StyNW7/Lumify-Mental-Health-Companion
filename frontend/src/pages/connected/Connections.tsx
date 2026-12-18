import { useMemo, useState } from 'react'
import {
  BellRing,
  Check,
  ChevronRight,
  Copy,
  HeartPulse,
  KeyRound,
  LineChart,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
  ClipboardList,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api } from '../../api/client'
import { LumifyBear, type BearPose } from '../../components/ui/LumifyBear'
import type {
  Contact,
  Link,
  Grant,
  Invite,
  Policy,
  SupportRequest,
} from '../../api/schema'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { Button } from '../../components/ui/Button'
import { Avatar, Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Toggle } from '../../components/ui/Controls'
import { Screen, Panel, Field, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, date, words } from './state'
import { initials, isValidPhone, normalizePhone, phoneHint } from '../../lib/format'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

type Relationship = Contact['relationship']
type Scope = Grant['scope']

const relationshipTone: Record<Relationship, 'brown' | 'apricot' | 'cream'> = {
  family: 'brown',
  guardian: 'brown',
  friend: 'apricot',
  other: 'cream',
}

/** Plain-language meaning of each sharing permission. */
const scopeInfo: Record<Scope, { icon: LucideIcon; label: Text; detail: Text }> = {
  safety_alerts: {
    icon: BellRing,
    label: { en: 'Safety alerts', id: 'Peringatan keamanan' },
    detail: { en: 'A gentle heads-up when you ask for support or Lumify notices you may need it.', id: 'Kabar lembut saat kamu meminta dukungan atau Lumify melihat kamu mungkin membutuhkannya.' },
  },
  wellbeing_pulse: {
    icon: HeartPulse,
    label: { en: 'Wellbeing pulse', id: 'Denyut kesejahteraan' },
    detail: { en: 'How many check-ins you made and the overall direction. No details.', id: 'Berapa kali kamu check-in dan arah umumnya. Tanpa detail.' },
  },
  mood_trend: {
    icon: LineChart,
    label: { en: 'Mood trend', id: 'Tren mood' },
    detail: { en: 'Weekly mood counts. Never your journal or conversations.', id: 'Jumlah mood mingguan. Tidak pernah jurnal atau percakapanmu.' },
  },
  trusted_contacts: {
    icon: Users,
    label: { en: 'Trusted contacts', id: 'Kontak terpercaya' },
    detail: { en: 'The names of the people in your Circle of Trust.', id: 'Nama orang-orang di Lingkar Kepercayaanmu.' },
  },
  safety_plan: {
    icon: ClipboardList,
    label: { en: 'Safety plan', id: 'Rencana keselamatan' },
    detail: { en: 'The steps you wrote for hard moments.', id: 'Langkah-langkah yang kamu tulis untuk saat sulit.' },
  },
  referral_status: {
    icon: Stethoscope,
    label: { en: 'Professional support status', id: 'Status bantuan profesional' },
    detail: { en: 'Whether you contacted a counsellor or made an appointment.', id: 'Apakah kamu sudah menghubungi konselor atau membuat janji.' },
  },
}
const guardianScopes: Scope[] = ['safety_alerts', 'wellbeing_pulse', 'mood_trend', 'trusted_contacts', 'safety_plan', 'referral_status']
const trustedScopes: Scope[] = ['safety_alerts']

function useCopy() {
  const { toast } = useToast()
  const { t } = useLang()
  return async (value: string, what: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast(t(`${what} copied`, `${what} disalin`), { tone: 'success' })
    } catch {
      toast(t('Could not copy. Select the text and copy it yourself.', 'Gagal menyalin. Pilih teksnya dan salin manual.'), { tone: 'warning' })
    }
  }
}

const waLink = (phone: string, message?: string) =>
  `https://wa.me/${phone.replace(/[^0-9]/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`

/* ============================== Circle page ============================== */

export function CirclePage() {
  const contacts = useRemote<Contact[]>('/v1/trusted-contacts', true)
  const links = useRemote<Link[]>('/v1/links', true)
  const { t } = useLang()
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const list = useMemo(() => contacts.value ?? [], [contacts.value])
  const open = list.find((c) => c.id === openId) ?? null
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const sorted = [...list].sort((a, b) => a.display_name.localeCompare(b.display_name))
    return q ? sorted.filter((c) => c.display_name.toLowerCase().includes(q) || (c.phone ?? '').includes(q)) : sorted
  }, [list, query])

  return (
    <Screen
      title={t('Circle of Trust', 'Lingkar Kepercayaan')}
      description={t(
        'The people you would reach out to on a hard day. Saving someone here shares nothing with them.',
        'Orang-orang yang akan kamu hubungi di hari yang berat. Menyimpan seseorang di sini tidak membagikan apa pun kepadanya.',
      )}
    >
      <HowItWorks />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-stretch">
        <Panel className="flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold text-brown-dark">
              {t('Contacts', 'Kontak')}
              {list.length ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-ink-secondary">{list.length}</span> : null}
            </h2>
            <Button size="sm" onClick={() => setAdding(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {t('Add contact', 'Tambah kontak')}
            </Button>
          </div>

          {list.length > 4 ? (
            <label className="relative block">
              <span className="sr-only">{t('Search contacts', 'Cari kontak')}</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search by name or number', 'Cari nama atau nomor')}
                className="h-10 w-full rounded-xl border border-line bg-background pl-10 pr-3 text-sm text-ink"
              />
            </label>
          ) : null}

          <RemoteState remote={contacts} />
          {!contacts.loading && !contacts.error && !list.length ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-apricot-50 text-apricot-700">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-brown-dark">{t('No one here yet', 'Belum ada siapa pun')}</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-secondary">
                {t('Add a friend or family member you trust. You can call or message them from here.', 'Tambahkan teman atau keluarga yang kamu percaya. Kamu bisa menelepon atau mengirim pesan dari sini.')}
              </p>
              <Button size="sm" variant="secondary" className="mt-4" onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t('Add your first contact', 'Tambah kontak pertama')}
              </Button>
            </div>
          ) : null}

          {filtered.length ? (
            <ul className="-mx-2 divide-y divide-line/70">
              {filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(c.id)}
                    className="group flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left transition-colors hover:bg-cream-tint/70 focus-visible:bg-cream-tint/70"
                  >
                    <Avatar initials={initials(c.display_name) || '?'} tone={relationshipTone[c.relationship]} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-brown-dark">{c.display_name}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {words(c.relationship)}
                        {c.phone ? ` · ${c.phone}` : ''}
                      </span>
                    </span>
                    <ContactStatus status={c.status} />
                    {c.status === 'active' || c.status === 'invited' ? (
                      <span className={cn('h-2 w-2 shrink-0 rounded-full sm:hidden', c.status === 'active' ? 'bg-sage' : 'bg-amber')} aria-hidden="true" />
                    ) : null}
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-brown" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : list.length ? (
            <p className="py-4 text-center text-sm text-ink-muted">{t('No contact matches your search.', 'Tidak ada kontak yang cocok.')}</p>
          ) : null}

          <div className="!mt-auto hidden items-end gap-4 border-t border-line pt-6 lg:flex">
            <LumifyBear pose="love" scale={0.45} />
            <div className="mb-2 rounded-2xl rounded-bl-sm bg-cream px-4 py-3 text-sm leading-relaxed">
              <p className="font-semibold text-brown-dark">{t('Who should be here?', 'Siapa yang sebaiknya ada di sini?')}</p>
              <p className="mt-0.5 text-ink-secondary">
                {t(
                  'Two or three people you could call at any hour: a parent, a close friend, a sibling. You can change this any time.',
                  'Dua atau tiga orang yang bisa kamu hubungi kapan saja: orang tua, sahabat, saudara. Kamu bisa mengubahnya kapan pun.',
                )}
              </p>
            </div>
          </div>
        </Panel>

        <LinksPanel links={links} contacts={list} />
      </div>

      <SupportRequestsPanel contacts={list} hideWhenEmpty />

      <AddContactDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(contact) => {
          setAdding(false)
          contacts.reload()
          if (contact) setOpenId(contact.id)
        }}
      />
      <ContactDialog
        contact={open}
        onClose={() => setOpenId(null)}
        onChanged={() => {
          contacts.reload()
          links.reload()
        }}
        onDeleted={() => {
          setOpenId(null)
          contacts.reload()
          links.reload()
        }}
      />
    </Screen>
  )
}

function HowItWorks() {
  const { t } = useLang()
  const steps: { pose: BearPose; title: string; text: string }[] = [
    {
      pose: 'love',
      title: t('Keep your people close', 'Simpan orang-orang terdekatmu'),
      text: t('Save the ones you would call on a hard day. Call or WhatsApp them right from here.', 'Simpan orang yang akan kamu hubungi di hari yang berat. Telepon atau WhatsApp langsung dari sini.'),
    },
    {
      pose: 'wave',
      title: t('Bring them in, if you like', 'Ajak mereka, kalau mau'),
      text: t('If they use Lumify too, send a one-time code so you can connect.', 'Kalau mereka juga pakai Lumify, kirim kode sekali pakai supaya kalian terhubung.'),
    },
    {
      pose: 'threeQuarter',
      title: t('You decide what they see', 'Kamu yang menentukan'),
      text: t('Safety alerts, your mood trend: switch each one on or off, whenever you want.', 'Peringatan keamanan, tren mood: nyalakan atau matikan satu per satu, kapan pun kamu mau.'),
    },
  ]
  return (
    <section
      aria-label={t('How Circle of Trust works', 'Cara kerja Lingkar Kepercayaan')}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cream via-cream-tint to-surface px-5 py-6 sm:px-8"
    >
      <ol className="relative grid gap-6 sm:grid-cols-3 sm:gap-4">
        {steps.map((step, i) => (
          <li key={step.title} className="relative flex items-end gap-4 sm:flex-col sm:items-center sm:text-center">
            {i < steps.length - 1 ? (
              <svg
                viewBox="0 0 120 30"
                className="pointer-events-none absolute left-[calc(50%+56px)] top-12 hidden w-[calc(100%-112px)] sm:block"
                aria-hidden="true"
                preserveAspectRatio="none"
              >
                <path d="M2 20C35 2 85 2 118 16" fill="none" className="stroke-apricot-300" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
              </svg>
            ) : null}
            <div className="flex h-[100px] w-[90px] shrink-0 items-end justify-center">
              <LumifyBear pose={step.pose} scale={0.4} />
            </div>
            <div className="min-w-0 pb-1 sm:max-w-[260px] sm:pb-0">
              <p className="font-serif text-lg leading-snug text-brown-dark">{step.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function ContactStatus({ status }: { status: Contact['status'] }) {
  const { t } = useLang()
  if (status === 'active')
    return (
      <Badge tone="sage" className="hidden sm:inline-flex">
        {t('Connected', 'Terhubung')}
      </Badge>
    )
  if (status === 'invited')
    return (
      <Badge tone="amber" className="hidden sm:inline-flex">
        {t('Invited', 'Diundang')}
      </Badge>
    )
  // Saved only: show the way in, so the invitation is not hidden in the details.
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-b from-apricot-400 to-apricot px-3 py-1 text-xs font-semibold text-white shadow-soft transition-transform group-hover:-translate-y-px">
      <KeyRound className="h-3 w-3" aria-hidden="true" />
      {t('Invite', 'Undang')}
    </span>
  )
}

/* ---------------------------- Add contact ---------------------------- */

function ContactFields({
  name,
  setName,
  phone,
  setPhone,
  relationship,
  setRelationship,
}: {
  name: string
  setName: (v: string) => void
  phone: string
  setPhone: (v: string) => void
  relationship?: Relationship
  setRelationship?: (v: Relationship) => void
}) {
  const { t } = useLang()
  return (
    <div className="space-y-4">
      <Field label={t('Name', 'Nama')}>
        <input data-autofocus className={inputClass} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={t('Phone (optional, with country code)', 'Telepon (opsional, dengan kode negara)')}>
        <input
          className={inputClass}
          type="tel"
          inputMode="tel"
          placeholder="+6281297894752"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onBlur={(e) => setPhone(normalizePhone(e.target.value))}
        />
      </Field>
      {relationship && setRelationship ? (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-brown-dark">{t('Relationship', 'Hubungan')}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(['friend', 'family', 'guardian', 'other'] as const).map((r) => (
              <label
                key={r}
                className={cn(
                  'cursor-pointer rounded-xl border px-3 py-2 text-center text-sm font-medium transition-all duration-200',
                  relationship === r
                    ? 'border-apricot bg-apricot-50 text-brown-dark ring-2 ring-apricot/15'
                    : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-brown-dark',
                )}
              >
                <input type="radio" className="sr-only" name="relationship" checked={relationship === r} onChange={() => setRelationship(r)} />
                {words(r)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  )
}

function AddContactDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (c: Contact | null) => void }) {
  const { t } = useLang()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [relationship, setRelationship] = useState<Relationship>('friend')
  const action = useAction()
  const submit = () =>
    void action.run(async () => {
      const normalized = normalizePhone(phone)
      setPhone(normalized)
      if (!name.trim()) throw new Error(t('Add a name first.', 'Isi nama terlebih dahulu.'))
      if (normalized && !isValidPhone(normalized)) throw new Error(phoneHint())
      const created = await api<Contact>('/v1/trusted-contacts', {
        method: 'POST',
        body: { display_name: name.trim(), phone: normalized || null, relationship },
      })
      setName('')
      setPhone('')
      setRelationship('friend')
      onAdded(created ?? null)
    })
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t('Add a contact', 'Tambah kontak')}
      description={t('Only you can see this list. Adding someone does not notify them.', 'Hanya kamu yang bisa melihat daftar ini. Menambahkan seseorang tidak memberi tahu mereka.')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Cancel', 'Batal')}
          </Button>
          <Button loading={action.busy} onClick={submit}>
            {t('Save contact', 'Simpan kontak')}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <ContactFields name={name} setName={setName} phone={phone} setPhone={setPhone} relationship={relationship} setRelationship={setRelationship} />
        <button type="submit" className="hidden" />
        <div className="mt-3">
          <Feedback error={action.error} />
        </div>
      </form>
    </Modal>
  )
}

/* ---------------------------- Contact details ---------------------------- */

function ContactDialog({
  contact,
  onClose,
  onChanged,
  onDeleted,
}: {
  contact: Contact | null
  onClose: () => void
  onChanged: () => void
  onDeleted: () => void
}) {
  const { t } = useLang()
  // Remember the last contact so the sheet keeps its content while it slides away.
  const [shown, setShown] = useState<Contact | null>(contact)
  if (contact && contact !== shown) setShown(contact)
  const c = contact ?? shown
  return (
    <Modal open={!!contact} onClose={onClose} size="md" title={t('Contact details', 'Detail kontak')}>
      {c ? <ContactDetails key={`${c.id}:${c.version}`} contact={c} onChanged={onChanged} onDeleted={onDeleted} /> : null}
    </Modal>
  )
}

function ContactDetails({ contact, onChanged, onDeleted }: { contact: Contact; onChanged: () => void; onDeleted: () => void }) {
  const { t } = useLang()
  const copy = useCopy()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [name, setName] = useState(contact.display_name)
  const [phone, setPhone] = useState(contact.phone ?? '')
  const action = useAction()
  const support = useAction()
  const connected = contact.status === 'active'

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center text-center">
        <Avatar initials={initials(contact.display_name) || '?'} size="xl" tone={relationshipTone[contact.relationship]} />
        <p className="mt-3 text-lg font-semibold text-brown-dark">{contact.display_name}</p>
        <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-secondary">
          {words(contact.relationship)}
          {connected ? <Badge tone="sage">{t('Connected on Lumify', 'Terhubung di Lumify')}</Badge> : contact.status === 'invited' ? <Badge tone="amber">{t('Invited', 'Diundang')}</Badge> : null}
        </p>
      </div>

      {/* Quick actions, like a phone's contact card */}
      <div className="grid grid-cols-3 gap-2">
        <QuickAction icon={Phone} label={t('Call', 'Telepon')} href={contact.phone ? `tel:${contact.phone}` : undefined} />
        <QuickAction icon={MessageCircle} label="WhatsApp" href={contact.phone ? waLink(contact.phone) : undefined} external />
        <QuickAction icon={Copy} label={t('Copy number', 'Salin nomor')} onClick={contact.phone ? () => copy(contact.phone!, t('Number', 'Nomor')) : undefined} />
      </div>
      {!contact.phone ? (
        <p className="-mt-2 text-center text-xs text-ink-muted">{t('Add a phone number to call or message from here.', 'Tambahkan nomor telepon untuk menelepon atau mengirim pesan dari sini.')}</p>
      ) : null}

      {/* Details */}
      <section className="rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h3 className="text-sm font-semibold text-brown-dark">{t('Details', 'Detail')}</h3>
          {!editing ? (
            <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-brown transition hover:bg-muted">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Edit', 'Ubah')}
            </button>
          ) : null}
        </div>
        {editing ? (
          <form
            className="space-y-4 p-4"
            onSubmit={(e) => {
              e.preventDefault()
              void action.run(async () => {
                const normalized = normalizePhone(phone)
                setPhone(normalized)
                if (normalized && !isValidPhone(normalized)) throw new Error(phoneHint())
                await api(`/v1/trusted-contacts/${contact.id}`, {
                  method: 'PATCH',
                  body: { display_name: name.trim(), phone: normalized || null, version: contact.version },
                })
                setEditing(false)
                onChanged()
              })
            }}
          >
            <ContactFields name={name} setName={setName} phone={phone} setPhone={setPhone} />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(false)
                  setName(contact.display_name)
                  setPhone(contact.phone ?? '')
                }}
              >
                {t('Cancel', 'Batal')}
              </Button>
              <Button type="submit" size="sm" loading={action.busy}>
                {t('Save', 'Simpan')}
              </Button>
            </div>
            <Feedback error={action.error} />
          </form>
        ) : (
          <dl className="divide-y divide-line/70 text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-ink-muted">{t('Phone', 'Telepon')}</dt>
              <dd className="font-medium text-brown-dark tabular">{contact.phone ?? '—'}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-ink-muted">{t('Relationship', 'Hubungan')}</dt>
              <dd className="font-medium text-brown-dark">{words(contact.relationship)}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-ink-muted">{t('Added', 'Ditambahkan')}</dt>
              <dd className="font-medium text-brown-dark">{date(contact.created_at)}</dd>
            </div>
          </dl>
        )}
      </section>

      {/* Lumify connection */}
      {connected ? (
        <section className="rounded-2xl border border-sage/30 bg-sage-soft/50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
            <ShieldCheck className="h-4 w-4 text-sage-deep" aria-hidden="true" />
            {t('Connected on Lumify', 'Terhubung di Lumify')}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            {t('Choose what they can see under “Who can see what”. You can also ask them for support through Lumify.', 'Pilih apa yang boleh mereka lihat di “Siapa melihat apa”. Kamu juga bisa meminta dukungan mereka lewat Lumify.')}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            loading={support.busy}
            onClick={() =>
              void support.run(async () => {
                await api('/v1/support-requests', { method: 'POST', body: { contact_id: contact.id, reason: 'user_request' } })
                onChanged()
              }, t('Request prepared. Confirm it under “Support requests” to send it.', 'Permintaan disiapkan. Konfirmasi di “Permintaan dukungan” untuk mengirimnya.'))
            }
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Ask for support', 'Minta dukungan')}
          </Button>
          <Feedback {...support} />
        </section>
      ) : (
        <InviteSection contact={contact} onChanged={onChanged} />
      )}

      {/* Delete */}
      <div className="border-t border-line pt-4">
        {confirmDelete ? (
          <div className="rounded-2xl border border-terracotta/30 bg-terracotta-soft/60 p-4">
            <p className="text-sm font-medium text-terracotta-dark">
              {t(`Remove ${contact.display_name}? Any Lumify connection and sharing with them ends too.`, `Hapus ${contact.display_name}? Koneksi Lumify dan berbagi data dengannya juga berakhir.`)}
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>
                {t('Keep', 'Batal')}
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(`/v1/trusted-contacts/${contact.id}`, { method: 'DELETE' })
                    onDeleted()
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Remove contact', 'Hapus kontak')}
              </Button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-terracotta-dark transition hover:bg-terracotta-soft">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t('Remove contact', 'Hapus kontak')}
          </button>
        )}
      </div>
    </div>
  )
}

function QuickAction({ icon: Icon, label, href, external, onClick }: { icon: LucideIcon; label: string; href?: string; external?: boolean; onClick?: () => void }) {
  const disabled = !href && !onClick
  const className = cn(
    'flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-semibold transition-all duration-200 ease-lumify',
    disabled
      ? 'cursor-not-allowed border-line bg-muted/60 text-ink-faint'
      : 'border-line bg-surface text-brown-dark hover:-translate-y-0.5 hover:border-apricot-300 hover:bg-apricot-50 hover:shadow-soft',
  )
  const inner = (
    <>
      <span className={cn('flex h-9 w-9 items-center justify-center rounded-full', disabled ? 'bg-muted' : 'bg-apricot-100 text-apricot-800')}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      {label}
    </>
  )
  if (href) {
    return (
      <a href={href} className={className} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {inner}
      </a>
    )
  }
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={className}>
      {inner}
    </button>
  )
}

/* ------------------------------ Invitations ------------------------------ */

function InviteSection({ contact, onChanged }: { contact: Contact; onChanged: () => void }) {
  const { t } = useLang()
  const copy = useCopy()
  const [kind, setKind] = useState<'trusted' | 'guardian'>(contact.relationship === 'guardian' ? 'guardian' : 'trusted')
  const [invite, setInvite] = useState<Invite | null>(null)
  const action = useAction()
  const appUrl = `${window.location.origin}/login`
  const message = invite
    ? t(
        `Hi ${contact.display_name}, I added you to my Circle of Trust on Lumify. Sign in at ${appUrl}, open "Circle of Trust" (or your guardian home), choose "Have an invitation code?" and enter this code: ${invite.code}\nIt can be used once and expires on ${date(invite.expires_at)}.`,
        `Hai ${contact.display_name}, aku menambahkanmu ke Lingkar Kepercayaanku di Lumify. Masuk di ${appUrl}, buka "Lingkar Kepercayaan" (atau beranda pendamping), pilih "Punya kode undangan?" lalu masukkan kode ini: ${invite.code}\nKode hanya bisa dipakai sekali dan berlaku sampai ${date(invite.expires_at)}.`,
      )
    : ''

  return (
    <section className="rounded-2xl border border-line bg-gradient-to-br from-cream-tint/80 to-surface p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
        <KeyRound className="h-4 w-4 text-apricot-700" aria-hidden="true" />
        {t('Invite to connect on Lumify', 'Undang untuk terhubung di Lumify')}
        <span className="text-xs font-normal text-ink-muted">{t('optional', 'opsional')}</span>
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
        {t(
          'Only needed if they also use Lumify and you want them to receive safety alerts or see something you choose. Saving their number is enough for calling.',
          'Hanya perlu jika mereka juga memakai Lumify dan kamu ingin mereka menerima peringatan keamanan atau melihat hal yang kamu pilih. Untuk menelepon, cukup simpan nomornya.',
        )}
      </p>

      {invite ? (
        <div className="mt-4 space-y-3 animate-fade-up">
          <div className="rounded-2xl border border-apricot-300 bg-surface p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-apricot-700">{t('One-time invitation code', 'Kode undangan sekali pakai')}</p>
            <code className="mt-1.5 block select-all break-all font-mono text-sm leading-relaxed text-brown-dark">{invite.code}</code>
            <p className="mt-1.5 text-[11px] text-ink-muted">
              {words(invite.kind)} · {t('expires', 'berlaku sampai')} {date(invite.expires_at)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => copy(invite.code, t('Code', 'Kode'))}>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Copy code', 'Salin kode')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => copy(message, t('Message', 'Pesan'))}>
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Copy message', 'Salin pesan')}
            </Button>
            {contact.phone ? (
              <a
                href={waLink(contact.phone, message)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-apricot-400 to-apricot px-3.5 text-sm font-semibold text-white shadow-apricot-glow transition hover:brightness-105"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Send via WhatsApp', 'Kirim lewat WhatsApp')}
              </a>
            ) : null}
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {t('Next: when they enter the code, you will see a request under “Who can see what”. Nothing is shared until you approve it.', 'Berikutnya: saat mereka memasukkan kode, permintaan akan muncul di “Siapa melihat apa”. Tidak ada yang dibagikan sebelum kamu setujui.')}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">{t('Invite as', 'Undang sebagai')}</legend>
            {(
              [
                ['trusted', t('Trusted contact', 'Kontak terpercaya'), t('Can receive safety alerts you allow.', 'Bisa menerima peringatan keamanan yang kamu izinkan.')],
                ['guardian', t('Guardian', 'Pendamping'), t('Can also see wellbeing summaries you allow.', 'Juga bisa melihat ringkasan kesejahteraan yang kamu izinkan.')],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={cn(
                  'cursor-pointer rounded-2xl border p-3 transition-all duration-200',
                  kind === value ? 'border-apricot bg-apricot-50 ring-2 ring-apricot/15' : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <input type="radio" className="sr-only" name="invite-kind" checked={kind === value} onChange={() => setKind(value)} />
                <span className="block text-sm font-semibold text-brown-dark">{label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-ink-secondary">{hint}</span>
              </label>
            ))}
          </fieldset>
          <Button
            size="sm"
            loading={action.busy}
            onClick={() =>
              void action.run(async () => {
                setInvite(await api<Invite>('/v1/invites', { method: 'POST', body: { contact_id: contact.id, kind } }))
                onChanged()
              }, '')
            }
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            {contact.status === 'invited' ? t('Generate a new code', 'Buat kode baru') : t('Generate invitation code', 'Buat kode undangan')}
          </Button>
          <Feedback error={action.error} />
        </div>
      )}
    </section>
  )
}

/* ------------------------ Connections and sharing ------------------------ */

type RemoteList<T> = { value?: T[]; error: string; loading: boolean; reload: () => void }

/**
 * Every Lumify connection, with what it may see as on/off switches. Used on
 * Circle of Trust, Privacy and the guardian home; pass `links` to share one
 * request with the page.
 */
export function LinksPanel({ links: given, contacts }: { links?: RemoteList<Link>; contacts?: Contact[] } = {}) {
  const { profile } = useAuth()
  const own = useRemote<Link[]>(given ? null : '/v1/links', true)
  const links = given ?? own
  const grants = useRemote<Grant[]>('/v1/grants', true)
  const { t } = useLang()
  const [showPast, setShowPast] = useState(false)
  const all = links.value ?? []
  const live = all.filter((l) => l.status !== 'revoked')
  const past = all.filter((l) => l.status === 'revoked')
  const waiting = live.filter((l) => l.subject_id === profile?.id && l.status === 'accepted').length
  // Someone who only supports others has nothing to switch on; say it their way.
  const sharer = !!contacts || live.some((l) => l.subject_id === profile?.id)

  return (
    <Panel>
      <div>
        <h2 className="flex items-center gap-2 text-[17px] font-semibold text-brown-dark">
          {sharer ? t('Who can see what', 'Siapa melihat apa') : t('Your connections', 'Koneksimu')}
          {waiting ? <Badge tone="amber" dot>{t(`${waiting} to approve`, `${waiting} perlu disetujui`)}</Badge> : null}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          {sharer
            ? t(
                'People connected to you on Lumify. Each switch is one thing they may see; everything starts off.',
                'Orang yang terhubung denganmu di Lumify. Tiap tombol adalah satu hal yang boleh mereka lihat; semuanya mati di awal.',
              )
            : t(
                'People you support on Lumify. They choose what you can see and can change it any time.',
                'Orang yang kamu dampingi di Lumify. Mereka yang memilih apa yang bisa kamu lihat dan bisa mengubahnya kapan saja.',
              )}
        </p>
      </div>

      <RemoteState remote={links} />
      {!links.loading && !links.error && !live.length ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-xs leading-relaxed text-ink-muted">
          {contacts
            ? t('No connections yet. Open a contact and choose “Generate invitation code” to connect with someone who uses Lumify.', 'Belum ada koneksi. Buka kontak lalu pilih “Buat kode undangan” untuk terhubung dengan seseorang yang memakai Lumify.')
            : t('No connections yet.', 'Belum ada koneksi.')}
        </p>
      ) : null}

      <ul className="space-y-3">
        {live.map((link) => (
          <LinkCard key={`${link.id}:${link.version}`} link={link} grants={grants} reload={() => { links.reload(); grants.reload() }} />
        ))}
      </ul>

      {past.length ? (
        <div>
          <button type="button" onClick={() => setShowPast((v) => !v)} className="text-xs font-semibold text-ink-muted transition-colors hover:text-brown">
            {showPast ? t('Hide ended connections', 'Sembunyikan koneksi yang berakhir') : t(`Show ${past.length} ended connection(s)`, `Tampilkan ${past.length} koneksi yang berakhir`)}
          </button>
          {showPast ? (
            <ul className="mt-2 space-y-1.5">
              {past.map((link) => (
                <li key={link.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2 text-xs text-ink-secondary">
                  <span className="truncate">
                    {link.subject_id === profile?.id ? link.recipient_display_name : link.subject_display_name} · {words(link.kind)}
                  </span>
                  <span>{t('Ended', 'Berakhir')}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {!sharer ? <AskForInvite /> : null}
      <AcceptInvite onAccepted={links.reload} />
    </Panel>
  )
}

function LinkCard({ link, grants, reload }: { link: Link; grants: RemoteList<Grant>; reload: () => void }) {
  const { profile } = useAuth()
  const { t } = useLang()
  const action = useAction()
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [pending, setPending] = useState<Scope | null>(null)
  const mine = link.subject_id === profile?.id
  const other = mine ? link.recipient_display_name : link.subject_display_name
  const scopes = link.kind === 'guardian' ? guardianScopes : trustedScopes
  const active = (grants.value ?? []).filter((g) => g.link_id === link.id && !g.revoked_at)
  const grantFor = (scope: Scope) => active.find((g) => g.scope === scope)

  const toggle = (scope: Scope, on: boolean) => {
    setPending(scope)
    void action
      .run(async () => {
        const existing = grantFor(scope)
        if (on && !existing) {
          const policy = await api<Policy>('/v1/policy')
          await api('/v1/grants', { method: 'POST', body: { link_id: link.id, scope, policy_version: policy.version } })
        } else if (!on && existing) {
          await api(`/v1/grants/${existing.id}`, { method: 'DELETE' })
        }
        grants.reload()
      }, on ? t(`${t(scopeInfo[scope].label)} shared.`, `${t(scopeInfo[scope].label)} dibagikan.`) : t(`${t(scopeInfo[scope].label)} turned off.`, `${t(scopeInfo[scope].label)} dimatikan.`))
      .finally(() => setPending(null))
  }

  return (
    <li className={cn('rounded-2xl border p-4', link.status === 'accepted' && mine ? 'border-amber/40 bg-amber-soft/40' : 'border-line bg-surface')}>
      <div className="flex items-center gap-3">
        <Avatar initials={initials(other) || '?'} tone={link.kind === 'guardian' ? 'brown' : 'apricot'} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-brown-dark">{other}</p>
          <p className="text-xs text-ink-muted">
            {mine
              ? link.kind === 'guardian'
                ? t('Your guardian', 'Pendampingmu')
                : t('Your trusted contact', 'Kontak terpercayamu')
              : link.kind === 'guardian'
                ? t('You are their guardian', 'Kamu pendampingnya')
                : t('You are their trusted contact', 'Kamu kontak terpercayanya')}
          </p>
        </div>
        <Badge tone={link.status === 'active' ? 'sage' : 'amber'}>
          {link.status === 'active' ? t('Connected', 'Terhubung') : t('Waiting', 'Menunggu')}
        </Badge>
      </div>

      {link.status === 'accepted' ? (
        mine ? (
          <div className="mt-4">
            <p className="text-sm text-brown-dark">
              {t(`${other} entered your invitation code. Approve to connect? Nothing is shared until you switch it on.`, `${other} memasukkan kode undanganmu. Setujui koneksi? Tidak ada yang dibagikan sampai kamu menyalakannya.`)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                loading={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(`/v1/links/${link.id}/approve`, { method: 'POST', body: { version: link.version } })
                    reload()
                  }, t('Connected.', 'Terhubung.'))
                }
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Approve', 'Setujui')}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(`/v1/links/${link.id}`, { method: 'DELETE' })
                    reload()
                  }, t('Declined.', 'Ditolak.'))
                }
              >
                {t('Decline', 'Tolak')}
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
            {t(`Waiting for ${other} to approve the connection.`, `Menunggu ${other} menyetujui koneksi.`)}
          </p>
        )
      ) : mine ? (
        <div className="mt-4 space-y-3 border-t border-line pt-4">
          <RemoteState remote={grants} />
          {scopes.map((scope) => {
            const info = scopeInfo[scope]
            return (
              <div key={scope} className="flex items-start gap-3">
                <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', grantFor(scope) ? 'bg-apricot-100 text-apricot-800' : 'bg-muted text-ink-muted')}>
                  <info.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <Toggle
                    checked={!!grantFor(scope)}
                    disabled={grants.loading || (action.busy && pending !== scope)}
                    onChange={(on) => toggle(scope, on)}
                    label={t(info.label)}
                    description={t(info.detail)}
                  />
                </div>
              </div>
            )
          })}
          {link.kind !== 'guardian' ? (
            <p className="text-[11px] leading-relaxed text-ink-muted">
              {t('Trusted contacts can only receive safety alerts. Invite someone as a guardian to share more.', 'Kontak terpercaya hanya bisa menerima peringatan keamanan. Undang sebagai pendamping untuk berbagi lebih.')}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
          {profile?.roles?.includes('guardian') && link.kind === 'guardian'
            ? t(`${other} decides what you can see. It appears in your guardian view.`, `${other} yang menentukan apa yang bisa kamu lihat. Tampil di tampilan pendampingmu.`)
            : t(`${other} decides what you can see, such as safety alerts.`, `${other} yang menentukan apa yang bisa kamu lihat, misalnya peringatan keamanan.`)}
        </p>
      )}

      <Feedback {...action} />

      {link.status === 'active' ? (
        <div className="mt-3 border-t border-line/70 pt-3">
          {confirmEnd ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-terracotta-dark">
                {t('End this connection? All sharing stops.', 'Akhiri koneksi ini? Semua berbagi data berhenti.')}
              </span>
              <Button size="sm" variant="ghost" onClick={() => setConfirmEnd(false)}>
                {t('Keep', 'Batal')}
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api(`/v1/links/${link.id}`, { method: 'DELETE' })
                    reload()
                  }, t('Connection ended.', 'Koneksi diakhiri.'))
                }
              >
                {t('End connection', 'Akhiri koneksi')}
              </Button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmEnd(true)} className="text-xs font-semibold text-ink-muted transition-colors hover:text-terracotta-dark">
              {t('End connection', 'Akhiri koneksi')}
            </button>
          )}
        </div>
      ) : null}
    </li>
  )
}

/**
 * A supporter cannot create the code themselves: the person who shares always
 * starts the connection. This drafts the message that asks them to.
 */
function AskForInvite() {
  const { t } = useLang()
  const { profile } = useAuth()
  const copy = useCopy()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'guardian' | 'trusted'>('guardian')
  const me = profile?.display_name?.trim() || t('me', 'aku')
  const them = name.trim()
  const role = kind === 'guardian' ? t('Guardian', 'Pendamping') : t('Trusted contact', 'Kontak terpercaya')
  const message = t(
    `Hi${them ? ` ${them}` : ''}, I would like to support you on Lumify. No pressure, and you decide what I can see.\n\nIf you are okay with it:\n1. Open Lumify and go to "Circle of Trust"\n2. Add ${me} as a contact (or open my name if I am already there)\n3. Tap "Invite", choose "${role}" and send me the code\n\nI will enter it on my side. Nothing is shared until you approve it.`,
    `Hai${them ? ` ${them}` : ''}, aku ingin mendampingimu lewat Lumify. Tidak ada paksaan, dan kamu yang menentukan apa yang boleh aku lihat.\n\nKalau kamu mau:\n1. Buka Lumify, masuk ke "Lingkar Kepercayaan"\n2. Tambahkan ${me} sebagai kontak (atau buka namaku kalau sudah ada)\n3. Ketuk "Undang", pilih "${role}" lalu kirim kodenya ke aku\n\nNanti aku masukkan di sisiku. Tidak ada yang dibagikan sebelum kamu setujui.`,
  )
  return (
    <details className="group rounded-2xl border border-apricot-200 bg-apricot-50/60 open:bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-brown-dark [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <Send className="h-4 w-4 text-apricot-700" aria-hidden="true" />
          {t('Ask someone to invite you', 'Minta seseorang mengundangmu')}
        </span>
        <ChevronRight className="h-4 w-4 text-ink-muted transition-transform group-open:rotate-90" aria-hidden="true" />
      </summary>
      <div className="space-y-3 px-4 pb-4">
        <p className="text-xs leading-relaxed text-ink-secondary">
          {t(
            'The invitation code always comes from the person you support, so they stay in charge of what they share. Send them this message and they can create one in a minute.',
            'Kode undangan selalu dibuat oleh orang yang kamu dampingi, supaya mereka tetap memegang kendali atas apa yang dibagikan. Kirim pesan ini dan mereka bisa membuatnya dalam semenit.',
          )}
        </p>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            className={cn(inputClass, 'text-sm')}
            value={name}
            maxLength={60}
            placeholder={t('Their name (optional)', 'Namanya (opsional)')}
            aria-label={t('Their name', 'Namanya')}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex rounded-xl border border-line bg-background p-1" role="radiogroup" aria-label={t('You would be their', 'Kamu akan menjadi')}>
            {(
              [
                ['guardian', t('Guardian', 'Pendamping')],
                ['trusted', t('Trusted contact', 'Kontak terpercaya')],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                onClick={() => setKind(value)}
                className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold transition', kind === value ? 'bg-surface text-brown-dark shadow-soft' : 'text-ink-muted hover:text-brown-dark')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="whitespace-pre-line rounded-2xl border border-line bg-cream-tint/60 p-3 text-xs leading-relaxed text-ink-secondary">{message}</p>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-apricot-400 to-apricot px-3 py-2 text-xs font-semibold text-white shadow-soft transition hover:brightness-105"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Send via WhatsApp', 'Kirim lewat WhatsApp')}
          </a>
          <Button size="sm" variant="secondary" onClick={() => void copy(message, t('Message', 'Pesan'))}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Copy message', 'Salin pesan')}
          </Button>
        </div>
      </div>
    </details>
  )
}

function AcceptInvite({ onAccepted }: { onAccepted: () => void }) {
  const { t } = useLang()
  const action = useAction()
  const [code, setCode] = useState('')
  return (
    <details className="group rounded-2xl border border-line bg-cream-tint/50 open:bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-brown-dark [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-apricot-700" aria-hidden="true" />
          {t('Have an invitation code?', 'Punya kode undangan?')}
        </span>
        <ChevronRight className="h-4 w-4 text-ink-muted transition-transform group-open:rotate-90" aria-hidden="true" />
      </summary>
      <form
        className="space-y-3 px-4 pb-4"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(async () => {
            await api('/v1/invites/accept', { method: 'POST', body: { code: code.trim() } })
            setCode('')
            onAccepted()
          }, t('Accepted. The person who invited you now needs to approve it.', 'Diterima. Orang yang mengundangmu sekarang perlu menyetujuinya.'))
        }}
      >
        <p className="text-xs leading-relaxed text-ink-secondary">
          {t('Someone who uses Lumify sent you a code so you can support them. Paste it here; they approve it, then choose what you may see.', 'Seseorang yang memakai Lumify mengirimimu kode agar kamu bisa mendampinginya. Tempel di sini; mereka menyetujui, lalu memilih apa yang boleh kamu lihat.')}
        </p>
        <input
          className={cn(inputClass, 'font-mono text-sm')}
          required
          minLength={32}
          maxLength={512}
          value={code}
          placeholder={t('Paste the code', 'Tempel kodenya')}
          aria-label={t('Invitation code', 'Kode undangan')}
          onChange={(e) => setCode(e.target.value)}
        />
        <Button type="submit" size="sm" loading={action.busy}>
          {t('Accept invitation', 'Terima undangan')}
        </Button>
        <Feedback {...action} />
      </form>
    </details>
  )
}

/* ----------------------------- Support requests ----------------------------- */

const requestTone: Record<SupportRequest['state'], 'amber' | 'sage' | 'neutral' | 'terracotta' | 'apricot'> = {
  awaiting_permission: 'amber',
  queued: 'apricot',
  provider_accepted: 'apricot',
  acknowledged: 'sage',
  failed: 'terracotta',
  cancelled: 'neutral',
  expired: 'neutral',
}

export function SupportRequestsPanel({ contacts, hideWhenEmpty }: { contacts?: Contact[]; hideWhenEmpty?: boolean } = {}) {
  const remote = useRemote<SupportRequest[]>('/v1/support-requests', true)
  const action = useAction()
  const { t } = useLang()
  const items = remote.value ?? []
  if (hideWhenEmpty && !remote.loading && !remote.error && !items.length) return null
  const nameOf = (id: string) => contacts?.find((c) => c.id === id)?.display_name
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold text-brown-dark">{t('Support requests', 'Permintaan dukungan')}</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {t('Nothing is sent until you confirm. “Delivered” does not mean they have read it yet.', 'Tidak ada yang terkirim sebelum kamu konfirmasi. “Tersampaikan” belum berarti sudah dibaca.')}
          </p>
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={remote.reload}>
          {t('Refresh', 'Muat ulang')}
        </Button>
      </div>
      <Feedback {...action} />
      <RemoteState remote={remote} empty={!items.length} />
      <ul className="space-y-2.5">
        {items.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-brown-dark">{nameOf(r.contact_id) ?? t('Trusted contact', 'Kontak terpercaya')}</p>
              <Badge tone={requestTone[r.state]}>{r.state === 'provider_accepted' ? t('Delivered', 'Tersampaikan') : words(r.state)}</Badge>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {date(r.created_at)} · {t('expires', 'berakhir')} {date(r.expires_at)}
            </p>
            {['awaiting_permission', 'queued'].includes(r.state) ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {r.state === 'awaiting_permission' ? (
                  <Button
                    size="sm"
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(async () => {
                        await api(`/v1/support-requests/${r.id}/confirm`, { method: 'POST', body: { confirmed: 'yes', version: r.version } })
                        remote.reload()
                      }, t('Sent. You can follow its status here.', 'Terkirim. Kamu bisa memantau statusnya di sini.'))
                    }
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('Confirm and send', 'Konfirmasi dan kirim')}
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      await api(`/v1/support-requests/${r.id}`, { method: 'DELETE' })
                      remote.reload()
                    }, t('Cancelled.', 'Dibatalkan.'))
                  }
                >
                  {t('Cancel', 'Batalkan')}
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
