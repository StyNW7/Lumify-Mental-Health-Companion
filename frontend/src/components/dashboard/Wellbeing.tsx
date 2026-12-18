import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LifeBuoy, RefreshCw, Sparkles } from 'lucide-react'
import { Card } from '../ui/Card'
import { LumifyBear } from '../ui/LumifyBear'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

/**
 * Gentle, non-clinical notes for the day. Written for Lumify, so there is no
 * borrowed or misattributed quotation. One note per calendar day, with an
 * optional "another one".
 */
export const notes: Text[] = [
  { en: 'Your feelings are valid, whatever they are today.', id: 'Perasaanmu valid, apa pun itu hari ini.' },
  { en: 'You surviving yesterday counts. Let’s take today one step at a time, together.', id: 'Kamu berhasil melewati kemarin, itu berarti. Mari jalani hari ini selangkah demi selangkah, bersama.' },
  { en: 'Rest is not a reward you have to earn. It is part of getting through.', id: 'Istirahat bukan hadiah yang harus kamu raih. Itu bagian dari bertahan.' },
  { en: 'You don’t need to have the right words. Starting is enough.', id: 'Kamu tidak perlu menemukan kata yang tepat. Memulai saja sudah cukup.' },
  { en: 'Small steps still move you forward, even on slow days.', id: 'Langkah kecil tetap membawamu maju, bahkan di hari yang lambat.' },
  { en: 'It is okay to ask for help. Reaching out is a sign of strength.', id: 'Tidak apa-apa meminta bantuan. Menghubungi orang lain adalah tanda kekuatan.' },
  { en: 'Be as kind to yourself as you would be to a friend.', id: 'Bersikaplah baik pada dirimu, seperti kamu baik pada sahabatmu.' },
  { en: 'Some days are about coping, not thriving. That is allowed.', id: 'Ada hari untuk sekadar bertahan, bukan berkembang. Itu tidak apa-apa.' },
  { en: 'You are more than a bad day, a grade or a deadline.', id: 'Kamu lebih dari sekadar hari yang buruk, nilai, atau tenggat waktu.' },
  { en: 'Breathe in slowly. Breathe out longer. You are here, right now.', id: 'Tarik napas perlahan. Hembuskan lebih panjang. Kamu ada di sini, saat ini.' },
  { en: 'Progress is not a straight line, and that’s okay.', id: 'Kemajuan tidak selalu lurus, dan itu tidak apa-apa.' },
  { en: 'You matter, even when it doesn’t feel that way.', id: 'Kamu berarti, bahkan saat rasanya tidak begitu.' },
  { en: 'Your screen can wait. Your breath is here now.', id: 'Layarmu bisa menunggu. Napasmu ada di sini sekarang.' },
  { en: 'A short walk without your phone is a small gift to your mind.', id: 'Jalan kaki sebentar tanpa ponsel adalah hadiah kecil untuk pikiranmu.' },
]

function dayIndex(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0)
  return Math.floor((date.getTime() - start.getTime()) / 86400000)
}

export function DailyMotivation({ className, aside, children }: { className?: string; aside?: ReactNode; children?: ReactNode }) {
  const [offset, setOffset] = useState(0)
  const { t } = useLang()
  const note = t(notes[(dayIndex() + offset) % notes.length])
  return (
    <Card
      padding="lg"
      className={cn(
        'relative overflow-hidden border-apricot-200/70 bg-gradient-to-br from-apricot-50 via-surface to-cream',
        className,
      )}
    >
      <div className={cn('relative', aside && 'grid items-center gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-6')}>
        <div className="min-w-0">
        <div className="flex items-start gap-4">
          <LumifyBear pose="love" className="w-14 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Daily motivation', 'Motivasi harian')}
            </p>
            <p key={note} className="mt-2 animate-fade-up font-serif text-[22px] leading-snug text-brown-dark" aria-live="polite">
              {note}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOffset((value) => value + 1)}
            className="rounded-xl p-2 text-ink-muted transition hover:bg-surface hover:text-brown-dark"
            aria-label={t('Show another note', 'Tampilkan catatan lain')}
            title={t('Another one', 'Yang lain')}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
        </div>
        {aside}
      </div>
    </Card>
  )
}

/** "Need help now?" — always one tap away on the user dashboard. */
export function SosButton() {
  const { pathname } = useLocation()
  const { t } = useLang()
  if (pathname === '/app/user/sos') return null
  return (
    <Link
      to="/app/user/sos"
      aria-label={t('Need help now? Open SOS help', 'Butuh bantuan sekarang? Buka Bantuan SOS')}
      className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full bg-gradient-to-b from-terracotta to-terracotta-dark py-2.5 pl-3 pr-3.5 text-sm font-semibold lg:py-3 lg:pl-3.5 lg:pr-4 text-white shadow-[0_8px_24px_rgba(181,101,79,0.38)] transition-transform duration-200 hover:-translate-y-0.5 md:bottom-6 md:right-6"
    >
      <span className="relative flex h-5 w-5 items-center justify-center">
        <span className="absolute inset-0 animate-ring-out rounded-full bg-white/50" aria-hidden="true" />
        <LifeBuoy className="relative h-5 w-5" aria-hidden="true" />
      </span>
      {/* Short on phones so it does not cover the page. */}
      <span className="lg:hidden">SOS</span>
      <span className="hidden lg:inline">{t('Need help now?', 'Butuh bantuan sekarang?')}</span>
    </Link>
  )
}
