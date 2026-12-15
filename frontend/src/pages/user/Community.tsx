import { Link } from 'react-router-dom'
import { BookHeart, Brain, Clock3, CloudMoon, Map, MapPin, ShieldCheck, UsersRound, Wind } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { useLang } from '../../i18n'

const rooms = [
  { icon: Brain, name: { en: 'Academic & work burnout', id: 'Burnout kuliah & kerja' }, about: { en: 'For study pressure, deadlines and always-on work.', id: 'Untuk tekanan belajar, tenggat, dan kerja tanpa henti.' } },
  { icon: CloudMoon, name: { en: 'Late-night anxiety', id: 'Cemas di malam hari' }, about: { en: 'When thoughts get loud at 3 AM.', id: 'Saat pikiran berisik pukul 3 pagi.' } },
  { icon: UsersRound, name: { en: 'Navigating loneliness', id: 'Menghadapi kesepian' }, about: { en: 'Connect with others who feel alone.', id: 'Terhubung dengan yang juga merasa sendiri.' } },
  { icon: Clock3, name: { en: 'Digital overload', id: 'Kelelahan digital' }, about: { en: 'Doomscrolling, notifications and screen fatigue.', id: 'Doomscrolling, notifikasi, dan lelah layar.' } },
  { icon: Wind, name: { en: 'Mindfulness practice', id: 'Latihan mindfulness' }, about: { en: 'Share calm techniques that help.', id: 'Berbagi teknik menenangkan yang membantu.' } },
  { icon: BookHeart, name: { en: 'Small wins', id: 'Kemenangan kecil' }, about: { en: 'Celebrate progress, however small.', id: 'Rayakan kemajuan, sekecil apa pun.' } },
]

/**
 * Grow · Community and MoodMap. Both need moderation and aggregation services
 * that are not live yet, so this page previews them honestly: no fake members,
 * messages or map data.
 */
export default function CommunityPage() {
  const { t } = useLang()
  return (
    <>
      <PageHeader
        eyebrow={t('Grow · Community', 'Grow · Komunitas')}
        title={t('You are not the only one.', 'Kamu tidak sendirian.')}
        description={t('Anonymous, moderated support rooms and a mood map are on the way.', 'Ruang dukungan anonim yang dimoderasi dan peta suasana hati sedang disiapkan.')}
        action={<Badge tone="apricot">{t('Coming soon', 'Segera hadir')}</Badge>}
      />

      <section aria-labelledby="rooms" className="mb-8">
        <h2 id="rooms" className="rule-accent mb-4 text-[17px] font-semibold tracking-headline text-brown-dark">
          {t('Support rooms', 'Ruang dukungan')}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room) => (
            <li key={room.name.en}>
              <Card padding="lg" className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-brown">
                  <room.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-semibold text-brown-dark">{t(room.name)}</p>
                <p className="mt-1 text-sm text-ink-secondary">{t(room.about)}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card padding="lg" tone="cream" className="relative overflow-hidden">
          <Map className="h-6 w-6 text-apricot-700" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-brown-dark">MoodMap</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
            {t(
              'See how people feel across Indonesia, anonymised and grouped by area, plus nearby mental health services.',
              'Lihat suasana hati masyarakat di seluruh Indonesia, anonim dan dikelompokkan per wilayah, beserta layanan kesehatan mental terdekat.',
            )}
          </p>
          <div className="dot-grid relative mt-5 flex h-32 items-center justify-center rounded-2xl border border-line bg-surface/70">
            <span className="relative flex gap-6" aria-hidden="true">
              <MapPin className="h-6 w-6 animate-float text-sage" />
              <MapPin className="h-6 w-6 animate-float text-apricot [animation-delay:-2s]" />
              <MapPin className="h-6 w-6 animate-float text-brown-soft [animation-delay:-4s]" />
            </span>
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col">
          <ShieldCheck className="h-6 w-6 text-sage" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-brown-dark">{t('Safe by design', 'Aman sejak awal')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            <li>· {t('Anonymous names. Your identity stays protected.', 'Nama anonim. Identitasmu tetap terlindungi.')}</li>
            <li>· {t('Moderated around the clock. Be kind.', 'Dimoderasi sepanjang waktu. Saling berbaik hati.')}</li>
            <li>· {t('Serious risk is routed to real people.', 'Risiko serius diarahkan ke orang nyata.')}</li>
          </ul>
          <div className="mt-auto flex items-center gap-4 pt-6">
            <LumifyBear pose="excited" className="w-16" />
            <p className="text-sm text-brown">
              {t('Until then, your', 'Sementara itu,')}{' '}
              <Link to="/app/user/circle" className="font-semibold underline decoration-apricot/50 underline-offset-4 hover:text-apricot">
                {t('Circle of Trust', 'Lingkar Kepercayaanmu')}
              </Link>{' '}
              {t('is one tap away.', 'hanya satu ketukan.')}
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
