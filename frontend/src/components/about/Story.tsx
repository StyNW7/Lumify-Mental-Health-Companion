import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  Check,
  EyeOff,
  Quote,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { prefersReducedMotion, scrollToTarget } from '../../lib/smoothScroll'
import { Reveal } from '../ui/Brand'
import { LumifyBear } from '../ui/LumifyBear'
import { CountUp } from '../landing/motion'
import { Chapter, Glow, Title } from './shared'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

const jump = (id: string) => {
  const node = document.getElementById(id)
  if (node) scrollToTarget(node, false)
}

/** True once the element has scrolled into view (immediately with reduced motion). */
function useSeen<T extends HTMLElement>(threshold = 0.35) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(() => prefersReducedMotion() || typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const node = ref.current
    if (!node || seen) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [threshold, seen])
  return [ref, seen] as const
}

/* ================================ 01 · Facts ================================ */

export function FactsHero() {
  const { t } = useLang()
  const [barRef, seen] = useSeen<HTMLDivElement>(0.5)
  return (
    <Chapter id="facts" className="overflow-hidden pb-20 pt-12 sm:pt-16 lg:pb-28">
      {/* Soft warm light behind the number */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(60%_55%_at_50%_30%,rgb(var(--c-apricot-100)/0.9),transparent_70%)]" />
      <div className="container-lumify relative text-center">
        <Reveal>
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-4 py-1.5 text-[13px] text-ink-secondary shadow-card">
            <span className="h-1.5 w-1.5 rounded-full bg-apricot" aria-hidden="true" />
            <span className="font-semibold text-brown-dark">{t('About Lumify', 'Tentang Lumify')}</span>
            <span aria-hidden="true">·</span>
            {t('the story behind it', 'cerita di baliknya')}
          </p>
        </Reveal>

        <Reveal delay={80}>
          <p className="mt-10 text-sm font-medium text-ink-muted">{t('Today in Indonesia,', 'Hari ini di Indonesia,')}</p>
          <p className="mt-2 font-serif leading-[0.9] tracking-[-0.035em] text-brown-dark">
            <span className="text-[112px] sm:text-[168px] lg:text-[200px]">1</span>
            <span className="mx-3 text-[56px] text-ink-muted sm:text-[80px] lg:text-[96px]">{t('in', 'dari')}</span>
            <span className="text-[112px] text-apricot-600 sm:text-[168px] lg:text-[200px] dark:text-apricot-500">3</span>
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-balance text-[26px] font-semibold leading-tight tracking-headline text-brown-dark sm:text-[36px]">
            {t('Indonesian teenagers live with a mental health problem.', 'remaja Indonesia hidup dengan masalah kesehatan mental.')}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t('Most of them carry it alone. Of every hundred who struggle, ', 'Sebagian besar menanggungnya sendirian. Dari setiap seratus yang kesulitan, ')}
            <strong className="font-semibold text-brown-dark">{t('fewer than three', 'kurang dari tiga')}</strong>
            {t(' ever reach a professional.', ' yang pernah sampai ke tenaga profesional.')}
          </p>
        </Reveal>

        {/* 100 people: 2.6 of them reach help */}
        <Reveal delay={140}>
          <div ref={barRef} className="mx-auto mt-12 max-w-4xl text-left">
            <div className="flex items-end justify-between gap-4 text-xs font-semibold">
              <span className="rounded-full bg-terracotta-soft px-2.5 py-1 text-terracotta-dark">
                {t('97.4% get no professional help', '97,4% tidak mendapat bantuan profesional')}
              </span>
              <span className="rounded-full bg-sage-soft px-2.5 py-1 text-sage-deep">2.6%</span>
            </div>
            <div className="mt-3 grid grid-cols-[repeat(50,minmax(0,1fr))] gap-[3px] sm:gap-1" aria-hidden="true">
              {Array.from({ length: 100 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    'aspect-square rounded-full transition-all duration-700 ease-lumify',
                    i >= 97 ? 'bg-sage' : 'bg-terracotta/70',
                    seen ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
                  )}
                  style={{ transitionDelay: `${seen ? i * 9 : 0}ms` }}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              {t('Each dot is one young person with a mental health problem. Green dots reached a professional.', 'Setiap titik adalah satu anak muda dengan masalah kesehatan mental. Titik hijau sampai ke tenaga profesional.')}
              <span className="ml-1 font-medium text-ink-secondary">I-NAMHS, 2022</span>
            </p>
          </div>
        </Reveal>

        <Reveal delay={200}>
          <dl className="mx-auto mt-14 grid max-w-4xl gap-px overflow-hidden rounded-3xl border border-line bg-line text-left sm:grid-cols-3">
            {[
              { value: <CountUp value={229} suffix={t(' million', ' juta')} />, label: t('Indonesians are online, living a digital-first life.', 'warga Indonesia sudah online, hidup serba digital.'), source: 'APJII, 2025' },
              { value: <><CountUp value={7} />{t('h 22m', ' jam 22 mnt')}</>, label: t('spent online every day, from work to rest to sleep.', 'dihabiskan online setiap hari, dari kerja sampai tidur.'), source: 'DataReportal, 2025' },
              { value: <CountUp value={363362} />, label: t('teenagers showed symptoms of depression in the national free health check.', 'remaja menunjukkan gejala depresi dalam Cek Kesehatan Gratis nasional.'), source: 'CKG Kemenkes, 2025' },
            ].map((stat) => (
              <div key={stat.source} className="bg-surface p-6">
                <dt className="font-serif text-[40px] leading-none text-brown-dark">{stat.value}</dt>
                <dd className="mt-3 text-sm leading-relaxed text-ink-secondary">{stat.label}</dd>
                <dd className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">{stat.source}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal delay={240}>
          <p className="mx-auto mt-16 max-w-2xl font-serif text-[26px] leading-snug text-brown-dark sm:text-[32px]">
            {t('More connected than ever. ', 'Lebih terhubung dari sebelumnya. ')}
            <Glow>{t('So why do so many feel alone?', 'Lalu kenapa banyak yang merasa sendirian?')}</Glow>
          </p>
          <button
            type="button"
            onClick={() => jump('problem')}
            className="group mt-7 inline-flex items-center gap-2 rounded-full bg-brown-dark px-5 py-2.5 text-sm font-semibold text-cream shadow-brown-glow transition hover:-translate-y-0.5"
          >
            {t('Find out', 'Cari tahu')}
            <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
          </button>
        </Reveal>
      </div>
    </Chapter>
  )
}

/* =============================== 02 · Problem =============================== */

const causes: { icon: LucideIcon; title: Text; body: Text; quote: Text }[] = [
  {
    icon: BellRing,
    title: { en: 'Always on', id: 'Selalu “on”' },
    body: {
      en: 'Notifications, deadlines and late-night scrolling leave no room to pause. Stress piles up before anyone notices.',
      id: 'Notifikasi, deadline, dan scrolling larut malam tidak menyisakan ruang untuk jeda. Stres menumpuk sebelum ada yang sadar.',
    },
    quote: { en: '“I know scrolling makes me anxious, but I can’t stop at night.”', id: '“Aku tahu scrolling bikin cemas, tapi aku tidak bisa berhenti di malam hari.”' },
  },
  {
    icon: EyeOff,
    title: { en: 'Afraid to speak', id: 'Takut bercerita' },
    body: {
      en: 'Stigma says struggling means weak or ungrateful. So people smile through the day and stay quiet.',
      id: 'Stigma bilang kesulitan berarti lemah atau kurang bersyukur. Jadi orang tersenyum seharian dan memilih diam.',
    },
    quote: { en: '“If I tell my parents, they’ll just say I’m weak.”', id: '“Kalau cerita ke orang tua, pasti dibilang lemah.”' },
  },
  {
    icon: Wallet,
    title: { en: 'Help is far', id: 'Bantuan terasa jauh' },
    body: {
      en: 'A session costs Rp300,000 to Rp1,000,000. Most apps feel rigid, and few are built for people with disabilities.',
      id: 'Satu sesi bisa Rp300.000 hingga Rp1.000.000. Kebanyakan aplikasi terasa kaku, dan sedikit yang dibuat untuk penyandang disabilitas.',
    },
    quote: { en: '“Meditation apps get boring. I read, but I don’t feel heard.”', id: '“Aplikasi meditasi cepat bosan. Cuma baca, tidak merasa didengar.”' },
  },
]

export function ProblemChapter() {
  const { t } = useLang()
  return (
    <Chapter id="problem" className="border-t border-line bg-cream-tint/50 py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal className="max-w-3xl">
          <Title>
            {t('It isn’t weakness. ', 'Ini bukan soal lemah. ')}
            <Glow>{t('It’s carrying everything alone', 'Ini soal menanggung semuanya sendirian')}</Glow>
            {t(', in a world that never switches off.', ', di dunia yang tidak pernah berhenti.')}
          </Title>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t(
              'Our phones connect us to everything except the help we need. Three things stand in the way.',
              'Ponsel menghubungkan kita ke segalanya, kecuali bantuan yang kita butuhkan. Ada tiga hal yang menghalangi.',
            )}
          </p>
        </Reveal>

        <ol className="mt-14 grid gap-5 lg:grid-cols-3">
          {causes.map((cause, index) => (
            <Reveal as="li" key={cause.title.en} delay={index * 90} className="flex">
              <article className="flex w-full flex-col rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta-dark">
                    <cause.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-3xl text-line-strong tabular" aria-hidden="true">{index + 1}</span>
                </div>
                <h3 className="mt-5 text-xl font-semibold text-brown-dark">{t(cause.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{t(cause.body)}</p>
                <p className="mt-auto flex gap-2 border-t border-dashed border-line pt-4 text-sm italic leading-relaxed text-brown">
                  <Quote className="mt-0.5 h-4 w-4 shrink-0 text-apricot" aria-hidden="true" />
                  {t(cause.quote)}
                </p>
              </article>
            </Reveal>
          ))}
        </ol>

        {/* The three causes converge on one result */}
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="hidden h-[70px] w-full lg:block" aria-hidden="true">
          <path d="M200 0 C200 45 600 25 600 70 M600 0 V70 M1000 0 C1000 45 600 25 600 70" fill="none" strokeWidth="1.6" strokeDasharray="5 6" className="stroke-apricot-300" />
        </svg>

        <Reveal delay={120}>
          <div className="mesh-deep grain relative mx-auto mt-8 max-w-3xl overflow-hidden rounded-[28px] bg-gradient-to-br from-brown-700 to-brown-900 px-6 py-10 text-center text-cream shadow-float lg:mt-0">
            <p className="mx-auto max-w-xl font-serif text-[28px] leading-tight sm:text-[36px]">
              <span className="text-cream/55">{t('The result: ', 'Akibatnya: ')}</span>
              {t('struggling quietly, until it becomes a crisis.', 'berjuang diam-diam, sampai menjadi krisis.')}
            </p>
            <button type="button" onClick={() => jump('research')} className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#EFC08A] transition-colors hover:text-cream">
              {t('See what the data says', 'Lihat apa kata data')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </div>
        </Reveal>
      </div>
    </Chapter>
  )
}

/* =============================== 03 · Research =============================== */

const findings: { value: string; text: Text; note: Text; source: string }[] = [
  {
    value: '2.6%',
    text: { en: 'of Indonesian teens with a mental health problem ever reach professional services.', id: 'remaja Indonesia dengan masalah kesehatan mental yang pernah mengakses layanan profesional.' },
    note: { en: 'The gap Lumify exists to close.', id: 'Kesenjangan yang ingin ditutup Lumify.' },
    source: 'I-NAMHS · 2022',
  },
  {
    value: '363,362',
    text: { en: 'teenagers showed symptoms of depression in one national screening.', id: 'remaja menunjukkan gejala depresi dalam satu skrining nasional.' },
    note: { en: 'And these are only the ones who were screened.', id: 'Dan itu hanya yang sempat diskrining.' },
    source: 'CKG Kemenkes · 2025',
  },
  {
    value: '40%',
    text: { en: 'of people with disabilities experience a mental health problem.', id: 'penyandang disabilitas mengalami gangguan kesehatan mental.' },
    note: { en: 'Yet most apps are built for only one kind of user.', id: 'Padahal kebanyakan aplikasi dibuat untuk satu jenis pengguna saja.' },
    source: 'Kemenkes RI · 2025',
  },
  {
    value: 'Rp300K–1M',
    text: { en: 'for a single session with a psychologist.', id: 'untuk satu sesi dengan psikolog.' },
    note: { en: 'Out of reach for most students and young workers.', id: 'Di luar jangkauan kebanyakan pelajar dan pekerja muda.' },
    source: 'PMC · 2025',
  },
  {
    value: '12 bn',
    text: { en: 'workdays are lost every year to depression and anxiety worldwide.', id: 'hari kerja hilang setiap tahun karena depresi dan kecemasan di dunia.' },
    note: { en: 'Wellbeing and productivity are the same problem.', id: 'Kesejahteraan dan produktivitas adalah masalah yang sama.' },
    source: 'WHO & ILO · 2022',
  },
]

const survey: { value: number; label: Text }[] = [
  { value: 94, label: { en: 'struggle to find a safe space to talk without judgement', id: 'kesulitan mencari ruang aman untuk bercerita tanpa dihakimi' } },
  { value: 90, label: { en: 'say cost stops them from getting help', id: 'bilang biaya menghalangi mereka mencari bantuan' } },
  { value: 88, label: { en: 'have never used a professional service or app', id: 'belum pernah memakai layanan profesional atau aplikasi' } },
  { value: 82, label: { en: 'fear social stigma', id: 'takut stigma sosial' } },
]

const wouldUse: { value: number; label: Text }[] = [
  { value: 95, label: { en: 'Affordable', id: 'Terjangkau' } },
  { value: 89, label: { en: 'Private by design', id: 'Privasi terjamin' } },
  { value: 85, label: { en: 'Interactive', id: 'Interaktif' } },
  { value: 83, label: { en: 'Easy to use', id: 'Mudah dipakai' } },
]

export function ResearchChapter() {
  const { t } = useLang()
  const [surveyRef, seen] = useSeen<HTMLDivElement>(0.3)
  return (
    <Chapter id="research" className="py-20 lg:py-28">
      <div className="container-lumify">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <Reveal>
            <Title>
              {t('The data agrees: ', 'Data sepakat: ')}
              <Glow>{t('this is real', 'ini nyata')}</Glow>
              {t(', and it is happening to millions.', ', dan terjadi pada jutaan orang.')}
            </Title>
          </Reveal>
          <Reveal delay={80}>
            <p className="text-base leading-relaxed text-ink-secondary sm:text-lg">
              {t(
                'Not an assumption. National surveys, global research, and the people we interviewed ourselves.',
                'Bukan asumsi. Survei nasional, riset global, dan orang-orang yang kami wawancarai sendiri.',
              )}
            </p>
          </Reveal>
        </div>

        {/* An editorial ledger, not a card grid: number, meaning, source. */}
        <ol className="mt-12 border-t border-line-strong/60">
          {findings.map((finding, index) => (
            <Reveal as="li" key={finding.source + index} delay={index * 60}>
              <div className="group grid gap-2 border-b border-line py-6 transition-colors hover:bg-cream-tint/50 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_auto] sm:items-baseline sm:gap-8 sm:px-3">
                <p className="whitespace-nowrap font-serif text-[40px] leading-none text-brown-dark transition-colors group-hover:text-apricot-700 sm:text-[48px]">{finding.value}</p>
                <div>
                  <p className="text-base font-medium leading-snug text-brown-dark sm:text-lg">{t(finding.text)}</p>
                  <p className="mt-1 text-sm text-ink-secondary">{t(finding.note)}</p>
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted sm:text-right">{finding.source}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        {/* Our own survey */}
        <Reveal delay={60}>
          <div ref={surveyRef} className="mt-14 grid gap-8 rounded-[28px] border border-line bg-surface p-6 shadow-card sm:p-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12">
            <div>
              <h3 className="text-xl font-semibold text-brown-dark">{t('We asked people ourselves.', 'Kami bertanya langsung.')}</h3>
              <p className="mt-1 text-sm text-ink-secondary">
                {t('Online survey of 55 people: 38 Gen Z, 12 Millennials, 5 Gen X. Plus in-depth interviews.', 'Survei daring 55 orang: 38 Gen Z, 12 Milenial, 5 Gen X. Ditambah wawancara mendalam.')}
              </p>
              <ul className="mt-7 space-y-5">
                {survey.map((row, index) => (
                  <li key={row.label.en}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-sm text-brown-dark">{t(row.label)}</span>
                      <span className="font-serif text-2xl text-brown-dark tabular">{row.value}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-terracotta/70 to-terracotta transition-[width] duration-1000 ease-lumify"
                        style={{ width: seen ? `${row.value}%` : '0%', transitionDelay: `${index * 120}ms` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-sage-soft/60 p-6">
              <p className="text-sm font-semibold text-brown-dark">{t('They would use a solution that is…', 'Mereka mau memakai solusi yang…')}</p>
              <ul className="mt-5 grid grid-cols-2 gap-3">
                {wouldUse.map((item) => (
                  <li key={item.label.en} className="rounded-2xl bg-surface p-4">
                    <p className="font-serif text-3xl text-sage-deep tabular">{item.value}%</p>
                    <p className="mt-1 text-xs font-medium text-ink-secondary">{t(item.label)}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm leading-relaxed text-brown">
                {t('And among people who had tried an app, ', 'Dan di antara yang pernah mencoba aplikasi, ')}
                <strong className="font-semibold">93%</strong>
                {t(' wished for a physical presence, something more human than a screen.', ' berharap ada kehadiran fisik, sesuatu yang lebih manusiawi dari layar.')}
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <figure className="mx-auto mt-16 max-w-3xl text-center">
            <blockquote className="font-serif text-[26px] leading-snug text-brown-dark sm:text-[34px]">
              {t('What is missing isn’t the will to feel better. It’s ', 'Yang hilang bukan keinginan untuk pulih. Melainkan ')}
              <Glow>{t('a safe, affordable first step', 'langkah pertama yang aman dan terjangkau')}</Glow>
              {t(', there the moment it is needed.', ', yang hadir tepat saat dibutuhkan.')}
            </blockquote>
            <figcaption className="mt-5 text-sm text-ink-secondary">
              {t('“Apps keep getting smarter, yet still fail to give personal, inclusive emotional support.”', '“Aplikasi makin canggih, namun masih gagal memberi dukungan emosional yang personal dan inklusif.”')}
              <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Inkster et al., 2018 · {t('paraphrased', 'parafrase')}</span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </Chapter>
  )
}

/* ================================= 04 · Joy ================================= */

const day: { time: string; title: Text; body: Text; missing: Text; mood: number; feeling: Text }[] = [
  {
    time: '07:00',
    title: { en: 'Woken by 43 notifications', id: 'Bangun karena 43 notifikasi' },
    body: { en: 'Class group chat, a shift reminder, a feed of friends who all look fine. The day starts already behind.', id: 'Grup kelas, pengingat shift, feed teman-teman yang tampak baik-baik saja. Hari dimulai dengan rasa tertinggal.' },
    missing: { en: 'A calm start', id: 'Awal yang tenang' },
    mood: 0.72,
    feeling: { en: 'Okay', id: 'Oke' },
  },
  {
    time: '13:00',
    title: { en: 'Studying, but scrolling', id: 'Belajar, tapi scrolling' },
    body: { en: 'She opens her laptop to study and loses an hour to her phone. The guilt makes it worse.', id: 'Dia buka laptop untuk belajar dan kehilangan satu jam di ponsel. Rasa bersalah membuatnya makin berat.' },
    missing: { en: 'Focus without burnout', id: 'Fokus tanpa burnout' },
    mood: 0.55,
    feeling: { en: 'Tired', id: 'Lelah' },
  },
  {
    time: '19:00',
    title: { en: 'Trying to open up', id: 'Mencoba terbuka' },
    body: { en: 'She tells her family she is exhausted. “You should be more grateful.” She stops talking.', id: 'Dia bilang ke keluarga bahwa dia lelah. “Kamu harusnya lebih bersyukur.” Dia berhenti bercerita.' },
    missing: { en: 'A space without judgement', id: 'Ruang tanpa penghakiman' },
    mood: 0.38,
    feeling: { en: 'Hurt', id: 'Terluka' },
  },
  {
    time: '23:00',
    title: { en: 'Looking for help', id: 'Mencari bantuan' },
    body: { en: 'A psychologist costs more than she can afford. A meditation app feels like reading a manual.', id: 'Biaya psikolog di luar kemampuannya. Aplikasi meditasi terasa seperti membaca buku panduan.' },
    missing: { en: 'Help that is affordable and human', id: 'Bantuan yang terjangkau dan manusiawi' },
    mood: 0.24,
    feeling: { en: 'Lonely', id: 'Kesepian' },
  },
  {
    time: '02:00',
    title: { en: 'Alone with it', id: 'Sendirian menanggungnya' },
    body: { en: 'Her chest is tight. Everyone is asleep. She doesn’t know who she could call.', id: 'Dadanya sesak. Semua orang tidur. Dia tidak tahu harus menghubungi siapa.' },
    missing: { en: 'Someone, right now', id: 'Seseorang, saat ini juga' },
    mood: 0.08,
    feeling: { en: 'Overwhelmed', id: 'Kewalahan' },
  },
]

export function JoyChapter() {
  const { t } = useLang()
  const [active, setActive] = useState(day.length - 1)
  const width = 1000
  const height = 220
  const x = (i: number) => 60 + (i * (width - 120)) / (day.length - 1)
  const y = (mood: number) => 24 + (1 - mood) * (height - 48)
  const path = day.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)} ${y(d.mood)}`).join(' ')
  const area = `${path} L${x(day.length - 1)} ${height} L${x(0)} ${height} Z`

  return (
    <Chapter id="joy" className="border-t border-line bg-gradient-to-b from-cream-tint/60 to-background py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal className="max-w-4xl">
          <Title>
            {t('Meet Joy. ', 'Kenalan dengan Joy. ')}
            <Glow>{t('Her story is the story of millions', 'Ceritanya adalah cerita jutaan')}</Glow>
            {t(' of young Indonesians.', ' anak muda Indonesia.')}
          </Title>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t(
              'Bright, hardworking, always smiling on campus. But every night she carries something no one sees.',
              'Cerdas, pekerja keras, selalu tersenyum di kampus. Tapi setiap malam dia memikul sesuatu yang tidak dilihat siapa pun.',
            )}
          </p>
        </Reveal>

        {/* Persona */}
        <Reveal delay={80}>
          <article className="mt-12 grid overflow-hidden rounded-[28px] border border-line bg-surface shadow-card lg:grid-cols-[minmax(0,1.15fr)_repeat(3,minmax(0,1fr))]">
            <div className="relative bg-gradient-to-br from-apricot-50 via-surface to-cream p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-apricot-300 to-apricot-700 font-serif text-3xl text-white shadow-apricot-glow" aria-hidden="true">J</span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{t('User persona', 'Persona pengguna')}</p>
                  <h3 className="text-2xl font-semibold text-brown-dark">Joy</h3>
                </div>
              </div>
              <ul className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-brown-dark">
                {[t('21 years old', '21 tahun'), t('University student', 'Mahasiswi'), t('Works part-time', 'Kerja paruh waktu'), t('Aiming for cum laude', 'Mengejar cum laude')].map((chip) => (
                  <li key={chip} className="rounded-full border border-line bg-surface px-3 py-1">{chip}</li>
                ))}
              </ul>
              <blockquote className="mt-6 font-serif text-[22px] leading-snug text-brown-dark">
                {t('“I just want somewhere safe to talk, without being told I’m ungrateful.”', '“Aku cuma ingin tempat aman untuk bercerita, tanpa dibilang kurang bersyukur.”')}
              </blockquote>
            </div>
            {[
              { title: t('Hopes', 'Harapan'), tone: 'bg-sage', items: [t('Graduate with honours', 'Lulus dengan pujian'), t('Make her family proud', 'Membanggakan keluarga'), t('Stay productive without burning out', 'Tetap produktif tanpa burnout')] },
              { title: t('Frustrations', 'Frustrasi'), tone: 'bg-terracotta', items: [t('Called weak or ungrateful when she opens up', 'Dibilang lemah atau kurang bersyukur saat terbuka'), t('Apps feel rigid and quickly get boring', 'Aplikasi terasa kaku dan cepat membosankan'), t('Nights are hardest, with no one to talk to', 'Malam paling berat, tanpa teman bicara')] },
              { title: t('What she needs', 'Yang dia butuhkan'), tone: 'bg-apricot', items: [t('A safe space, 24/7, without judgement', 'Ruang aman, 24/7, tanpa penghakiman'), t('To see what triggers her stress', 'Melihat pemicu stresnya'), t('Support that feels human', 'Dukungan yang terasa manusiawi')] },
            ].map((col) => (
              <div key={col.title} className="border-t border-line p-6 sm:p-7 lg:border-l lg:border-t-0">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-brown-dark">
                  <span className={cn('h-2 w-2 rounded-full', col.tone)} aria-hidden="true" />
                  {col.title}
                </h4>
                <ul className="mt-4 space-y-3">
                  {col.items.map((item) => (
                    <li key={item} className="text-sm leading-relaxed text-ink-secondary">{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </article>
        </Reveal>

        {/* One day before Lumify */}
        <Reveal delay={60}>
          <div className="mt-16">
            <h3 className="font-serif text-[28px] leading-tight text-brown-dark sm:text-[34px]">
              {t('Before Lumify: ', 'Sebelum Lumify: ')}
              <span className="text-ink-secondary">{t('always connected, never supported.', 'selalu terhubung, tak pernah didukung.')}</span>
            </h3>
            <p className="mt-2 text-sm text-ink-muted">{t('One ordinary day in Joy’s life. Select a moment.', 'Satu hari biasa dalam hidup Joy. Pilih satu momen.')}</p>

            <div className="mt-8 rounded-[28px] border border-line bg-surface p-4 shadow-card sm:p-6">
              <div className="relative">
                <svg viewBox={`0 0 ${width} ${height}`} className="hidden h-[220px] w-full sm:block" role="img" aria-label={t('Joy’s mood falls through the day, from okay in the morning to overwhelmed at 2 a.m.', 'Mood Joy turun sepanjang hari, dari oke di pagi hari hingga kewalahan pukul 02.00.')}>
                  <defs>
                    <linearGradient id="joy-area" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--c-apricot-500))" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="rgb(var(--c-apricot-500))" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[0.25, 0.5, 0.75].map((g) => (
                    <line key={g} x1="40" x2={width - 40} y1={y(g)} y2={y(g)} strokeDasharray="3 6" className="stroke-line" />
                  ))}
                  <text x="0" y={y(0.9)} className="fill-ink-muted text-[13px]">{t('High', 'Tinggi')}</text>
                  <text x="0" y={y(0.05)} className="fill-ink-muted text-[13px]">{t('Low', 'Rendah')}</text>
                  <path d={area} fill="url(#joy-area)" />
                  <path d={path} fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-apricot" />
                  {day.map((d, i) => (
                    <g key={d.time} onClick={() => setActive(i)} className="cursor-pointer">
                      <circle cx={x(i)} cy={y(d.mood)} r={i === active ? 11 : 7} className={cn('transition-all duration-300', i === active ? 'fill-apricot stroke-surface' : 'fill-surface stroke-apricot')} strokeWidth="3" />
                      <text x={x(i)} y={y(d.mood) - 18} textAnchor="middle" className={cn('text-[13px] font-semibold transition-opacity', i === active ? 'fill-brown-dark opacity-100' : 'fill-ink-muted opacity-70')}>
                        {t(d.feeling)}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <ol className="mt-4 grid gap-2 sm:grid-cols-5">
                {day.map((d, i) => (
                  <li key={d.time}>
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      onMouseEnter={() => setActive(i)}
                      aria-pressed={i === active}
                      className={cn(
                        'flex h-full w-full flex-col rounded-2xl border p-4 text-left transition-all duration-300 ease-lumify',
                        i === active ? 'border-apricot-300 bg-apricot-50 shadow-soft' : 'border-line bg-background hover:border-apricot-200',
                      )}
                    >
                      <span className="flex items-center justify-between gap-2 text-xs font-semibold tabular text-apricot-700">
                        {d.time}
                        <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-ink-secondary sm:hidden">{t(d.feeling)}</span>
                      </span>
                      <span className="mt-1 text-sm font-semibold leading-snug text-brown-dark">{t(d.title)}</span>
                      <span className={cn('mt-2 text-xs leading-relaxed text-ink-secondary', i === active ? 'block' : 'hidden sm:block')}>{t(d.body)}</span>
                      <span className="mt-auto pt-3 text-[11px] font-semibold text-terracotta-dark">
                        {t('Missing', 'Yang hilang')}: {t(d.missing)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Reveal>
      </div>
    </Chapter>
  )
}

/* ============================ The 2 a.m. climax ============================ */

const DOTS = 364 // ≈ 363,362 teens with depression symptoms, about 1,000 each
const JOY_DOT = 26 * 6 + 17

export function NightClimax() {
  const { t } = useLang()
  const [gridRef, seen] = useSeen<HTMLDivElement>(0.25)
  return (
    <section className="mesh-deep grain relative overflow-hidden bg-gradient-to-b from-brown-900 to-[#1c140e] py-20 text-cream lg:py-28" aria-labelledby="night-title">
      <div className="container-lumify relative">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-3 py-1 text-xs font-semibold tabular tracking-[0.12em] text-cream/75">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#EFC08A]" aria-hidden="true" />
              02:00 · {t('another sleepless night', 'malam tanpa tidur lagi')}
            </p>
            <h2 id="night-title" className="mt-6 font-serif text-[34px] leading-[1.1] tracking-headline sm:text-[46px]">
              {t('“Who can I talk to ', '“Siapa yang bisa kuajak bicara ')}
              <span className="text-[#EFC08A]">{t('right now', 'sekarang')}</span>
              {t(', without being judged?”', ', tanpa dihakimi?”')}
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-cream/70 sm:text-base">
              {t(
                'Each dot is about 1,000 teenagers who showed signs of depression in 2025. One of them could be Joy, or someone you know.',
                'Setiap titik mewakili sekitar 1.000 remaja yang menunjukkan gejala depresi pada 2025. Salah satunya bisa Joy, atau seseorang yang kamu kenal.',
              )}
            </p>
          </Reveal>

          <div ref={gridRef} className="relative" aria-hidden="true">
            <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-[5px] sm:gap-2">
              {Array.from({ length: DOTS }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    'relative aspect-square rounded-full transition-all duration-700 ease-lumify',
                    i === JOY_DOT ? 'z-10 bg-[#EFC08A] ring-4 ring-[#EFC08A]/30' : 'bg-cream/15',
                    seen ? 'opacity-100' : 'opacity-0',
                  )}
                  style={{ transitionDelay: seen ? `${(i % 26) * 18 + Math.floor(i / 26) * 22}ms` : '0ms' }}
                >
                  {i === JOY_DOT ? (
                    <>
                      <span className="absolute inset-0 animate-ping rounded-full bg-[#EFC08A]/60" />
                      <span className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#EFC08A] px-2 py-0.5 text-[11px] font-bold text-brown-900">
                        Joy?
                      </span>
                    </>
                  ) : null}
                </span>
              ))}
            </div>
          </div>
        </div>

        <Reveal delay={100}>
          <div className="mx-auto mt-20 max-w-4xl border-t border-cream/15 pt-14 text-center">
            <p className="text-sm font-semibold text-[#EFC08A]">{t('The million-dollar question', 'Pertanyaan satu juta dolar')}</p>
            <p className="mt-4 font-serif text-[26px] leading-snug sm:text-[36px]">
              {t(
                'How do we create a safe space where anyone can cry and talk without the slightest fear of being judged, and feel heard and supported instead?',
                'Bagaimana kita menciptakan ruang aman, di mana siapa pun bisa menangis dan bercerita tanpa sedikit pun takut dihakimi, dan justru merasa didengar dan didukung?',
              )}
            </p>
            <p className="mt-14 text-xl font-semibold text-cream/55 sm:text-2xl">{t('Joy doesn’t need to be stronger.', 'Joy tidak perlu menjadi lebih kuat.')}</p>
            <p className="mt-2 font-serif text-[34px] leading-tight sm:text-[48px]">
              {t('She needs to ', 'Dia hanya perlu ')}
              <span className="text-[#EFC08A]">{t('not be alone.', 'tidak sendirian.')}</span>
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* =============================== 05 · Answer =============================== */

const mapping: { from: Text; to: Text; detail: Text }[] = [
  {
    from: { en: 'Always on', id: 'Selalu “on”' },
    to: { en: 'Mindful pauses & digital balance', id: 'Jeda mindful & keseimbangan digital' },
    detail: { en: 'Focus sessions, breathing, a wind-down for the night.', id: 'Sesi fokus, napas, wind-down untuk malam.' },
  },
  {
    from: { en: 'Afraid to speak', id: 'Takut bercerita' },
    to: { en: 'A judgement-free space, 24/7', id: 'Ruang tanpa penghakiman, 24/7' },
    detail: { en: 'Talk by voice or text, privately, any hour.', id: 'Bicara lewat suara atau teks, privat, kapan pun.' },
  },
  {
    from: { en: 'Help is far', id: 'Bantuan terasa jauh' },
    to: { en: 'Free first steps that lead to real care', id: 'Langkah awal gratis menuju layanan nyata' },
    detail: { en: 'Self-care, trusted people, then professionals.', id: 'Perawatan diri, orang terpercaya, lalu profesional.' },
  },
]

export function AnswerChapter() {
  const { t } = useLang()
  return (
    <Chapter id="answer" className="overflow-hidden py-20 lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_80%_20%,rgb(var(--c-apricot-100)/0.7),transparent_70%)]" />
      <div className="container-lumify relative">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <Reveal>
            <Title className="lg:text-[64px]">
              {t('Then, ', 'Lalu, ')}
              <Glow>{t('Lumify arrives.', 'Lumify hadir.')}</Glow>
            </Title>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              {t(
                'A digital wellbeing and mental health companion for early support: a web app and a huggable AIoT plush, built on one framework.',
                'Teman digital wellbeing dan kesehatan mental untuk dukungan sejak dini: aplikasi web dan boneka AIoT yang bisa dipeluk, dibangun di atas satu kerangka.',
              )}
            </p>
            <p className="mt-6 font-serif text-[28px] text-brown-dark sm:text-[34px]">
              <span className="text-brown-600">Detect.</span> <span className="text-apricot-600 dark:text-apricot-500">Support.</span> <span className="text-sage-deep">Grow.</span>
            </p>
          </Reveal>
          <Reveal delay={100} className="flex justify-center lg:justify-end">
            <div className="relative">
              <span aria-hidden="true" className="absolute inset-6 rounded-full bg-apricot-200/60 blur-3xl" />
              <LumifyBear pose="welcome" className="relative w-56 sm:w-64" />
            </div>
          </Reveal>
        </div>

        <ul className="mt-14 space-y-3">
          {mapping.map((row, index) => (
            <Reveal as="li" key={row.from.en} delay={index * 90}>
              <div className="grid items-center gap-3 rounded-3xl border border-line bg-surface p-4 shadow-card sm:grid-cols-[minmax(0,0.8fr)_auto_minmax(0,1.4fr)] sm:gap-6 sm:p-5">
                <p className="text-sm font-semibold text-ink-muted line-through decoration-terracotta/60 decoration-2">{t(row.from)}</p>
                <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-apricot-100 text-apricot-800 sm:flex" aria-hidden="true">
                  <ArrowRight className="h-4 w-4" />
                </span>
                <div>
                  <p className="flex items-center gap-2 text-base font-semibold text-brown-dark">
                    <Check className="h-4 w-4 shrink-0 text-sage-deep" aria-hidden="true" />
                    {t(row.to)}
                  </p>
                  <p className="mt-0.5 pl-6 text-sm text-ink-secondary">{t(row.detail)}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal delay={120}>
          <p className="mx-auto mt-10 max-w-2xl text-center text-base leading-relaxed text-ink-secondary">
            {t('Not a replacement for psychologists. ', 'Bukan pengganti psikolog. ')}
            <strong className="font-semibold text-brown-dark">{t('Lumify is the first step that leads to them.', 'Lumify adalah langkah pertama yang mengantar ke sana.')}</strong>
          </p>
        </Reveal>
      </div>
    </Chapter>
  )
}
