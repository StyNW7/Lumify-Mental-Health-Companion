import type { ReactNode } from 'react'
import { HeartHandshake, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { LumifyBear } from '../components/ui/LumifyBear'
import { Logo } from '../components/ui/Brand'
import { Waveform } from '../components/voice/VoiceOrb'
import { DisplayToggles } from '../components/ui/Toggles'
import { useLang } from '../i18n'

interface AuthLayoutProps {
  children: ReactNode
  quote?: string
  attribution?: string
}

export function AuthLayout({ children, quote, attribution }: AuthLayoutProps) {
  const { t } = useLang()
  const promises = [
    { icon: LockKeyhole, text: t('Private by default: you choose what is saved.', 'Privat sejak awal: kamu yang memilih apa yang disimpan.') },
    { icon: HeartHandshake, text: t('Support, not diagnosis. Humans stay in the loop.', 'Dukungan, bukan diagnosis. Manusia tetap terlibat.') },
    { icon: Sparkles, text: t('Detect · Support · Grow, a little every day.', 'Detect · Support · Grow, sedikit demi sedikit setiap hari.') },
  ]
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Editorial brand panel */}
      <aside className="mesh-deep grain relative hidden overflow-hidden bg-gradient-to-br from-brown-600 via-brown-800 to-brown-900 px-12 py-14 text-cream lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 top-10 h-[420px] w-[420px] rounded-full bg-apricot/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-[360px] w-[360px] rounded-full bg-custard/10 blur-3xl"
        />

        <Logo to="/" variant="light" />

        <div className="relative max-w-lg">
          <p className="font-serif text-[46px] leading-[1.12] tracking-headline text-cream">
            {quote ?? t('A safe space starts with being heard.', 'Ruang aman dimulai dari didengarkan.')}
          </p>
          <p className="mt-6 inline-flex items-center gap-2.5 text-sm uppercase tracking-eyebrow text-custard">
            <span className="h-px w-7 bg-custard/50" aria-hidden="true" />
            {attribution ?? t('The Lumify philosophy', 'Filosofi Lumify')}
          </p>

          <ul className="mt-10 space-y-3">
            {promises.map((item) => (
              <li key={item.text} className="flex items-start gap-3 text-sm leading-relaxed text-cream/80">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream/[0.1] text-custard">
                  <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-center gap-4 rounded-3xl border border-cream/15 bg-cream/[0.06] p-5 backdrop-blur-sm">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E8B478] to-[#B8763A] shadow-[0_8px_22px_rgba(184,118,58,0.4)]">
              <span className="h-5 w-9">
                <Waveform state="speaking" bars={5} />
              </span>
            </span>
            <div>
              <p className="text-sm font-semibold text-cream">{t('Lumify is listening', 'Lumify siap mendengar')}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-cream/65">
                {t('Voice first, private by default, human connected.', 'Mengutamakan suara, privat, tetap terhubung dengan manusia.')}
              </p>
            </div>
          </div>
        </div>

        <p className="relative inline-flex items-center gap-2 text-xs text-cream/60">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          {t('Designed for support, not diagnosis.', 'Dirancang untuk mendukung, bukan mendiagnosis.')}
        </p>
      </aside>

      {/* Form panel */}
      <div className="relative flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:min-h-0 lg:px-14 lg:py-8">
        <div className="flex items-center justify-between gap-3">
          <div className="lg:invisible">
            <Logo to="/" />
          </div>
          <DisplayToggles />
        </div>
        <div className="flex flex-1 items-center py-8 lg:py-10">
          <div className="mx-auto w-full max-w-md">
            <LumifyBear pose="wave" className="mx-auto mb-5 w-20 sm:w-24" />
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
