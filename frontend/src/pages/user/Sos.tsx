import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HeartHandshake, MessageCircle, PhoneCall, Users, Wind, Hand } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { BreathingCircle, GroundingSteps } from '../../components/dashboard/Grounding'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { SafetyPlanPanel } from '../connected/Account'

type Mode = 'help' | 'breathe' | 'ground'

const modes: { key: Mode; label: Text; icon: typeof PhoneCall }[] = [
  { key: 'help', label: { en: 'Emergency help', id: 'Bantuan darurat' }, icon: PhoneCall },
  { key: 'breathe', label: { en: 'Breathing', id: 'Pernapasan' }, icon: Wind },
  { key: 'ground', label: { en: 'Grounding', id: 'Grounding' }, icon: Hand },
]

/** SOS Panic Protocol: three calm options, one tap each. */
export default function SosPage() {
  const [mode, setMode] = useState<Mode>('help')
  const { t } = useLang()
  return (
    <>
      <PageHeader
        title={t('You are not alone.', 'Kamu tidak sendirian.')}
        description={t('Choose what you need right now. Take it one breath at a time.', 'Pilih yang kamu butuhkan sekarang. Satu napas demi satu napas.')}
      />

      <div
        role="tablist"
        aria-label={t('SOS options', 'Pilihan SOS')}
        className="mb-6 flex w-full max-w-xl rounded-2xl border border-line bg-muted p-1.5 shadow-inset"
      >
        {modes.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={mode === item.key}
            onClick={() => setMode(item.key)}
            className={cn(
              'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-all duration-300 ease-lumify min-[420px]:flex-row min-[420px]:gap-2 min-[420px]:px-3 min-[420px]:py-2.5 min-[420px]:text-sm',
              mode === item.key ? 'bg-surface text-brown-dark shadow-soft' : 'text-ink-secondary hover:text-brown-dark',
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden="true" />
            <span className="truncate">{t(item.label)}</span>
          </button>
        ))}
      </div>

      <div key={mode} className="animate-fade-up">
        {mode === 'help' ? (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <Card padding="lg" className="flex flex-col items-center justify-center text-center">
              <a
                href="tel:112"
                className="group relative flex h-44 w-44 flex-col items-center justify-center rounded-full bg-gradient-to-b from-terracotta to-terracotta-dark text-white shadow-[0_12px_36px_rgba(181,101,79,0.4)] transition-transform duration-300 hover:scale-[1.03]"
              >
                <span className="absolute inset-0 animate-ring-out rounded-full bg-terracotta/40" aria-hidden="true" />
                <PhoneCall className="relative h-9 w-9" aria-hidden="true" />
                <span className="relative mt-2 text-lg font-bold">{t('Call 112', 'Telepon 112')}</span>
                <span className="relative text-xs text-white/80">{t('Emergency, Indonesia', 'Darurat, Indonesia')}</span>
              </a>
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink-secondary">
                {t('If you or someone else may be in danger, call now or go to the nearest hospital.', 'Jika kamu atau orang lain dalam bahaya, telepon sekarang atau pergi ke rumah sakit terdekat.')}
              </p>
            </Card>

            <div className="space-y-3">
              <a
                href="tel:119"
                className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-apricot-300 hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-apricot-50 text-apricot-700">
                  <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-brown-dark">SEJIWA · 119 ext. 8</span>
                  <span className="block text-sm text-ink-secondary">{t('Mental health support line', 'Layanan dukungan kesehatan jiwa')}</span>
                </span>
              </a>
              <Link
                to="/app/user/circle"
                className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-sage hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage-deep">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-brown-dark">{t('Someone you trust', 'Orang yang kamu percaya')}</span>
                  <span className="block text-sm text-ink-secondary">{t('Reach your Circle of Trust', 'Hubungi Lingkar Kepercayaanmu')}</span>
                </span>
              </Link>
              <Link
                to="/app/user/lumify"
                className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brown-300 hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold text-brown-dark">{t('Talk to Lumify', 'Ngobrol dengan Lumify')}</span>
                  <span className="block text-sm text-ink-secondary">{t('A calm voice, right now', 'Suara yang tenang, saat ini juga')}</span>
                </span>
              </Link>
              <div className="rounded-3xl bg-cream/80 p-5 text-sm text-brown">
                <p className="font-semibold text-brown-dark">{t('Quick tips', 'Tips cepat')}</p>
                <ul className="mt-2 space-y-1.5">
                  <li>· {t('Breathe slowly. Let the out-breath be longer.', 'Bernapas perlahan. Buat hembusan lebih panjang.')}</li>
                  <li>· {t('Feel your feet on the floor.', 'Rasakan telapak kakimu di lantai.')}</li>
                  <li>· {t('This feeling will pass.', 'Perasaan ini akan berlalu.')}</li>
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        {mode === 'breathe' ? (
          <Card padding="lg" className="mx-auto max-w-xl text-center">
            <p className="text-sm text-ink-secondary">{t('In for 4, hold for 4, out for 6. Follow the circle.', 'Tarik 4, tahan 4, hembuskan 6. Ikuti lingkarannya.')}</p>
            <BreathingCircle minutes={1} />
          </Card>
        ) : null}

        {mode === 'ground' ? (
          <Card padding="lg" className="mx-auto max-w-2xl">
            <h2 className="text-lg font-semibold text-brown-dark">Grounding 5-4-3-2-1</h2>
            <p className="mb-5 mt-1 text-sm text-ink-secondary">{t('Use your senses to come back to now.', 'Gunakan indramu untuk kembali ke saat ini.')}</p>
            <GroundingSteps />
          </Card>
        ) : null}
      </div>

      <div id="safety-plan" className="mt-8 scroll-mt-24">
        <SafetyPlanPanel />
      </div>

      <p className="mt-8 text-xs leading-relaxed text-ink-muted">
        {t('Lumify is not an emergency service and does not contact anyone for you from this page.', 'Lumify bukan layanan darurat dan tidak menghubungi siapa pun atas namamu dari halaman ini.')}
      </p>
    </>
  )
}
