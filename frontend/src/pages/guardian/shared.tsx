import { useEffect, useState } from 'react'
import { Check, Copy, MessageCircle, MessageSquareText, Phone } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReachOut, Subject } from '../../api/schema'
import { api } from '../../api/client'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Badge'
import { initials } from '../../lib/format'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'

export function SubjectSwitcher({ subjects, value, onChange }: { subjects: Subject[]; value?: string; onChange: (id: string) => void }) {
  const { t } = useLang()
  if (subjects.length < 2) return null
  return (
    <div role="radiogroup" aria-label={t('Person you support', 'Orang yang kamu dampingi')} className="flex flex-wrap gap-2">
      {subjects.map((s) => {
        const active = s.id === value
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(s.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-sm font-medium transition-all duration-200 ease-lumify',
              active ? 'border-brown bg-brown text-cream shadow-soft' : 'border-line bg-surface text-ink-secondary hover:border-apricot-300',
            )}
          >
            <Avatar size="sm" initials={initials(s.display_name)} tone={active ? 'cream' : 'apricot'} />
            {s.display_name}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------ Reach out ------------------------------ */

/** Digits only, for wa.me links. */
const waNumber = (phone: string) => phone.replace(/[^0-9]/g, '')

/**
 * Compose a message and pick how to send it. With an alert, the API supplies
 * the shared phone number (if any) and a suggested message.
 */
interface ReachOutProps {
  open: boolean
  onClose: () => void
  name: string
  alertId?: string
  initial?: string
}

export function ReachOutDialog(props: ReachOutProps) {
  const { t } = useLang()
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      title={t(`Reach out to ${props.name}`, `Sapa ${props.name}`)}
      description={t('Edit the message so it sounds like you, then choose how to send it.', 'Sesuaikan pesannya agar terdengar seperti kamu, lalu pilih cara mengirim.')}
    >
      {/* Mounted only while open, so every opening starts from a fresh draft. */}
      {props.open ? <ReachOutBody {...props} /> : null}
    </Modal>
  )
}

function ReachOutBody({ name, alertId, initial }: ReachOutProps) {
  const { t } = useLang()
  const [draft, setDraft] = useState<string | null>(initial ?? null)
  const [reach, setReach] = useState<ReachOut | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!alertId) return
    const controller = new AbortController()
    api<ReachOut>(`/v1/alerts/${alertId}/reach-out`, { signal: controller.signal })
      .then(setReach)
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message)
      })
    return () => controller.abort()
  }, [alertId])

  // The API's suggested message is written in English; offer it in the reader's language.
  const suggested = reach ? t(reach.message_template, 'Aku ada di sini untukmu. Kabari aku kapan pun kamu siap.') : ''
  const text = draft ?? suggested
  const phone = reach?.phone ?? null
  const encoded = encodeURIComponent(text)
  const options: { icon: LucideIcon; label: string; href: string; external?: boolean }[] = [
    ...(phone ? [{ icon: Phone, label: t('Call', 'Telepon'), href: `tel:${phone}` }] : []),
    { icon: MessageCircle, label: 'WhatsApp', href: phone ? `https://wa.me/${waNumber(phone)}?text=${encoded}` : `https://wa.me/?text=${encoded}`, external: true },
    ...(phone ? [{ icon: MessageSquareText, label: 'SMS', href: `sms:${phone}?body=${encoded}` }] : []),
  ]

  return (
    <div className="space-y-4">
      <label className="block space-y-2 text-sm font-medium">
        <span className="text-brown-dark">{t('Message', 'Pesan')}</span>
        <textarea
          value={text}
          onChange={(e) => {
            setDraft(e.target.value)
            setCopied(false)
          }}
          rows={4}
          maxLength={600}
          className="w-full resize-none rounded-2xl border border-line bg-background p-3.5 text-sm leading-relaxed text-ink focus:border-apricot-300 focus:outline-none"
        />
      </label>
      {error ? <p className="text-sm text-terracotta-dark">{error}</p> : null}
      {alertId && reach && !phone ? (
        <p className="text-xs text-ink-muted">
          {t(`${name} has not shared a phone number, so send the message from your own chat app.`, `${name} belum membagikan nomor telepon, jadi kirim pesan dari aplikasi chat milikmu.`)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <a
            key={o.label}
            href={o.href}
            target={o.external ? '_blank' : undefined}
            rel={o.external ? 'noreferrer' : undefined}
            className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300"
          >
            <o.icon className="h-4 w-4" aria-hidden="true" />
            {o.label}
          </a>
        ))}
        <Button
          type="button"
          variant="secondary"
          disabled={!text.trim()}
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(() => setCopied(true))
          }}
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? t('Copied', 'Tersalin') : t('Copy', 'Salin')}
        </Button>
      </div>
    </div>
  )
}
