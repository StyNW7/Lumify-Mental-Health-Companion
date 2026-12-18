import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Check,
  Flag,
  Footprints,
  HeartPulse,
  Loader2,
  Sprout,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Reveal } from '../ui/Brand'
import { ButtonLink } from '../ui/Button'
import { LumifyBear } from '../ui/LumifyBear'
import { aboutFeatures } from '../../lib/aboutTour'
import { Chapter, Glow, Title, useOpenFeature } from './shared'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

/* =============================== 07 · Impact =============================== */

const change: { stage: Text; icon: LucideIcon; title: Text; body: Text }[] = [
  {
    stage: { en: 'Activity', id: 'Aktivitas' },
    icon: Footprints,
    title: { en: 'People check in and pause, daily', id: 'Orang check-in dan berjeda, setiap hari' },
    body: { en: 'A few minutes a day to name a mood, breathe, or focus.', id: 'Beberapa menit sehari untuk menamai mood, bernapas, atau fokus.' },
  },
  {
    stage: { en: 'Output', id: 'Keluaran' },
    icon: HeartPulse,
    title: { en: 'Stress is noticed early', id: 'Stres disadari lebih awal' },
    body: { en: 'Patterns surface in days, not after a breakdown.', id: 'Pola terlihat dalam hitungan hari, bukan setelah tumbang.' },
  },
  {
    stage: { en: 'Outcome', id: 'Hasil' },
    icon: Users,
    title: { en: 'Help is sought sooner', id: 'Bantuan dicari lebih cepat' },
    body: { en: 'From self-care to trusted people to professionals.', id: 'Dari perawatan diri, ke orang terpercaya, lalu profesional.' },
  },
  {
    stage: { en: 'Impact', id: 'Dampak' },
    icon: Sprout,
    title: { en: 'A healthier, more productive generation', id: 'Generasi yang lebih sehat dan produktif' },
    body: { en: 'Resilient young people for Indonesia Emas 2045.', id: 'Anak muda yang tangguh untuk Indonesia Emas 2045.' },
  },
]

const commitments: { value: Text; label: Text; note: Text }[] = [
  { value: { en: '1 million', id: '1 juta' }, label: { en: 'first users', id: 'pengguna pertama' }, note: { en: 'Goal of the national launch plan', id: 'Target rencana peluncuran nasional' } },
  { value: { en: '24/7', id: '24/7' }, label: { en: 'someone to talk to', id: 'teman bicara' }, note: { en: 'Day and night, voice or text', id: 'Siang dan malam, suara atau teks' } },
  { value: { en: '1 tap', id: '1 ketuk' }, label: { en: 'to crisis help', id: 'ke bantuan krisis' }, note: { en: 'SOS on every page', id: 'SOS di setiap halaman' } },
  { value: { en: '0', id: '0' }, label: { en: 'data shared without consent', id: 'data dibagikan tanpa izin' }, note: { en: 'Every permission starts off', id: 'Setiap izin mati secara bawaan' } },
  { value: { en: '2', id: '2' }, label: { en: 'languages', id: 'bahasa' }, note: { en: 'Bahasa Indonesia and English', id: 'Bahasa Indonesia dan Inggris' } },
  { value: { en: 'WHO-5', id: 'WHO-5' }, label: { en: 'to measure change', id: 'untuk mengukur perubahan' }, note: { en: 'A validated wellbeing index', id: 'Indeks kesejahteraan tervalidasi' } },
]

const phases: { year: string; name: Text; steps: Text[]; current?: boolean }[] = [
  {
    year: '2026',
    name: { en: 'MVP foundation', id: 'Fondasi MVP' },
    steps: [
      { en: 'Q1 · Build the MVP', id: 'Q1 · Pengembangan MVP' },
      { en: 'Q2 · Alpha pilot on campuses', id: 'Q2 · Uji pilot alpha di kampus' },
      { en: 'Q3 · Iterate on feedback', id: 'Q3 · Iterasi dari umpan balik' },
      { en: 'Q4 · Partners & IP registration', id: 'Q4 · Mitra & registrasi HAKI' },
    ],
    current: true,
  },
  {
    year: '2027',
    name: { en: 'National soft launch', id: 'Soft launch nasional' },
    steps: [
      { en: 'Q1 · Clinical validation', id: 'Q1 · Validasi klinis' },
      { en: 'Q2 · Early commercial launch', id: 'Q2 · Peluncuran komersial awal' },
      { en: 'Q3 · Mental health awareness campaign', id: 'Q3 · Kampanye kesadaran kesehatan mental' },
      { en: 'Q4 · B2B with campuses & workplaces', id: 'Q4 · Kolaborasi B2B kampus & kantor' },
    ],
  },
  {
    year: '2028',
    name: { en: 'Gradual expansion', id: 'Ekspansi bertahap' },
    steps: [
      { en: 'Q1 · Full national launch', id: 'Q1 · Peluncuran nasional penuh' },
      { en: 'Q2 · Feature upgrades', id: 'Q2 · Peningkatan fitur' },
      { en: 'Q3 · Communities & schools', id: 'Q3 · Komunitas & sekolah' },
      { en: 'Q4 · Prepare to go global', id: 'Q4 · Persiapan ekspansi global' },
    ],
  },
]

const beneficiaries: { icon: LucideIcon; title: Text; body: Text }[] = [
  { icon: HeartPulse, title: { en: 'Young people', id: 'Anak muda' }, body: { en: 'A safe space without stigma, any hour, in their language.', id: 'Ruang aman tanpa stigma, kapan pun, dalam bahasanya.' } },
  { icon: Users, title: { en: 'Families & guardians', id: 'Keluarga & pendamping' }, body: { en: 'Peace of mind that respects consent.', id: 'Rasa tenang yang menghormati izin.' } },
  { icon: Building2, title: { en: 'Campuses, workplaces & clinics', id: 'Kampus, kantor & klinik' }, body: { en: 'Earlier, better-prepared referrals.', id: 'Rujukan yang lebih awal dan lebih siap.' } },
  { icon: Flag, title: { en: 'Indonesia', id: 'Indonesia' }, body: { en: 'Less of the Rp100 trillion lost each year to depression (WHO, 2025).', id: 'Mengurangi kerugian Rp100 triliun per tahun akibat depresi (WHO, 2025).' } },
]

export function ImpactChapter() {
  const { t } = useLang()
  return (
    <Chapter id="impact" className="py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal className="mx-auto max-w-3xl text-center">
          <Title>
            {t('From struggling alone ', 'Dari berjuang sendirian ')}
            <Glow>{t('to support that arrives early.', 'menuju dukungan yang datang lebih awal.')}</Glow>
          </Title>
          <p className="mt-5 text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t('How Lumify creates change, and what we hold ourselves to.', 'Bagaimana Lumify menciptakan perubahan, dan apa yang kami pegang teguh.')}
          </p>
        </Reveal>

        {/* Theory of change */}
        <ol className="mt-14 grid gap-3 md:grid-cols-4">
          {change.map((step, index) => (
            <Reveal as="li" key={step.stage.en} delay={index * 90} className="relative">
              <div
                className={cn(
                  'flex h-full flex-col rounded-3xl border p-5 sm:p-6',
                  index === change.length - 1 ? 'border-sage/40 bg-sage-soft/70' : 'border-line bg-surface shadow-card',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl', index === change.length - 1 ? 'bg-sage text-white' : 'bg-apricot-100 text-apricot-800')}>
                    <step.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{t(step.stage)}</span>
                </div>
                <p className="mt-5 text-lg font-semibold leading-snug text-brown-dark">{t(step.title)}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{t(step.body)}</p>
              </div>
              {index < change.length - 1 ? (
                <span className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-apricot md:flex" aria-hidden="true">
                  <ArrowRight className="h-3 w-3" />
                </span>
              ) : null}
            </Reveal>
          ))}
        </ol>

        {/* Commitments */}
        <Reveal delay={60}>
          <div className="mt-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="font-serif text-[28px] text-brown-dark sm:text-[34px]">{t('What we hold ourselves to', 'Yang kami pegang teguh')}</h3>
              <p className="text-xs text-ink-muted">{t('One goal and five promises built into the product today.', 'Satu target dan lima janji yang sudah ada di produk hari ini.')}</p>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-3 lg:grid-cols-6">
              {commitments.map((item, index) => (
                <div key={item.value.en} className={cn('bg-surface p-5', index === 0 && 'bg-apricot-50')}>
                  <dt className="font-serif text-[34px] leading-none text-brown-dark">{t(item.value)}</dt>
                  <dd className="mt-2 text-sm font-semibold text-brown-dark">{t(item.label)}</dd>
                  <dd className="mt-1 text-xs text-ink-muted">{t(item.note)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>

        {/* Roadmap */}
        <Reveal delay={60}>
          <div className="mt-16">
            <h3 className="font-serif text-[28px] text-brown-dark sm:text-[34px]">{t('Pilot first, then scale nationally', 'Uji coba dulu, lalu skala nasional')}</h3>
            <ol className="relative mt-8 grid gap-4 md:grid-cols-3">
              <span aria-hidden="true" className="absolute left-0 right-0 top-[22px] hidden h-px bg-gradient-to-r from-apricot via-apricot-300 to-line md:block" />
              {phases.map((phase, index) => (
                <li key={phase.year} className="relative">
                  <span
                    className={cn(
                      'relative z-10 inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold',
                      phase.current ? 'border-apricot bg-apricot text-white shadow-apricot-glow' : 'border-line bg-surface text-brown-dark',
                    )}
                  >
                    {t(`Phase ${index + 1}`, `Fase ${index + 1}`)} · {phase.year}
                  </span>
                  {phase.current ? (
                    <span className="relative z-10 ml-2 inline-flex items-center gap-1.5 rounded-full bg-background px-2 py-0.5 text-xs font-semibold text-apricot-700">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-apricot" aria-hidden="true" />
                      {t('We are here', 'Kami di sini')}
                    </span>
                  ) : null}
                  <div className="mt-4 rounded-3xl border border-line bg-surface p-5 shadow-card">
                    <p className="text-lg font-semibold text-brown-dark">{t(phase.name)}</p>
                    <ul className="mt-3 space-y-2">
                      {phase.steps.map((step) => (
                        <li key={step.en} className="text-sm text-ink-secondary">{t(step)}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        {/* Who feels it */}
        <Reveal delay={60}>
          <div className="mt-16">
            <h3 className="font-serif text-[28px] text-brown-dark sm:text-[34px]">{t('Who feels the impact', 'Siapa yang merasakan dampaknya')}</h3>
            <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {beneficiaries.map((b) => (
                <li key={b.title.en} className="border-t border-line-strong/60 pt-4">
                  <b.icon className="h-5 w-5 text-apricot-700" aria-hidden="true" />
                  <p className="mt-3 font-semibold text-brown-dark">{t(b.title)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{t(b.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </Chapter>
  )
}

/* ================================ 08 · SDGs ================================ */

const themeFit: { focus: Text; how: Text; features: string[] }[] = [
  { focus: { en: 'Managing stress', id: 'Mengelola stres' }, how: { en: 'Notice it early, calm it in minutes.', id: 'Sadari lebih awal, tenangkan dalam hitungan menit.' }, features: ['checkin', 'toolkit', 'sos'] },
  { focus: { en: 'Work & study efficiency', id: 'Efisiensi kerja & belajar' }, how: { en: 'Focus without burning out, screens in balance.', id: 'Fokus tanpa burnout, layar yang seimbang.' }, features: ['focus', 'wellbeing', 'motivation'] },
  { focus: { en: 'Mental health', id: 'Kesehatan mental' }, how: { en: 'Someone to talk to, and a path to real care.', id: 'Teman bicara, dan jalan menuju layanan nyata.' }, features: ['talk', 'circle', 'professional'] },
]

export function SdgChapter() {
  const { t } = useLang()
  const name = (id: string) => {
    const f = aboutFeatures.find((x) => x.id === id)
    return f ? t(f.short) : id
  }
  return (
    <Chapter id="sdgs" className="border-t border-line bg-cream-tint/50 py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal className="max-w-3xl">
          <Title>
            {t('Built for SDG 3, ', 'Dibangun untuk SDG 3, ')}
            <Glow>{t('and for a healthier digital life.', 'dan untuk hidup digital yang lebih sehat.')}</Glow>
          </Title>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          {/* Primary goal */}
          <Reveal>
            <article className="flex h-full flex-col overflow-hidden rounded-[28px] border border-line bg-surface shadow-card">
              <div className="flex items-center gap-4 bg-[#4C9F38] p-6 text-white">
                <span className="font-serif text-6xl leading-none">3</span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">{t('Primary goal', 'Tujuan utama')}</p>
                  <p className="text-xl font-semibold">{t('Good health and well-being', 'Kehidupan sehat dan sejahtera')}</p>
                </div>
              </div>
              <ul className="divide-y divide-line">
                {[
                  { n: '3.4', text: t('Promote mental health and well-being: early, preventive support before a crisis.', 'Meningkatkan kesehatan mental dan kesejahteraan: dukungan dini dan preventif sebelum krisis.') },
                  { n: '3.8', text: t('Access to essential health services: free first steps and a clear path to professionals.', 'Akses ke layanan kesehatan esensial: langkah awal gratis dan jalur jelas menuju profesional.') },
                ].map((target) => (
                  <li key={target.n} className="flex gap-4 p-6">
                    <span className="font-serif text-3xl leading-none text-[#3f8a2e] dark:text-[#8fd27a]">{target.n}</span>
                    <p className="text-sm leading-relaxed text-brown-dark">{target.text}</p>
                  </li>
                ))}
              </ul>
              <div className="grid border-t border-line sm:grid-cols-2">
                {[
                  { n: '4', color: 'bg-[#C5192D]', title: t('Quality education', 'Pendidikan berkualitas'), text: t('Students who can focus, rest and learn.', 'Pelajar yang bisa fokus, istirahat, dan belajar.') },
                  { n: '10', color: 'bg-[#DD1367]', title: t('Reduced inequalities', 'Berkurangnya kesenjangan'), text: t('Free, bilingual, accessible to people with disabilities.', 'Gratis, dwibahasa, ramah penyandang disabilitas.') },
                ].map((goal, i) => (
                  <div key={goal.n} className={cn('flex gap-3 p-5', i === 1 && 'border-t border-line sm:border-l sm:border-t-0')}>
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-serif text-xl text-white', goal.color)}>{goal.n}</span>
                    <div>
                      <p className="text-sm font-semibold text-brown-dark">SDG {goal.n} · {goal.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{goal.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-auto border-t border-line bg-cream-tint/60 px-6 py-4 text-xs leading-relaxed text-ink-secondary">
                {t(
                  'Also in step with Indonesia Emas 2045 and the rights of persons with disabilities (UU No. 8/2016).',
                  'Juga sejalan dengan Indonesia Emas 2045 dan hak penyandang disabilitas (UU No. 8/2016).',
                )}
              </p>
            </article>
          </Reveal>

          {/* Theme fit */}
          <Reveal delay={90}>
            <article className="mesh-deep grain relative h-full overflow-hidden rounded-[28px] bg-gradient-to-br from-brown-700 to-brown-900 p-6 text-cream shadow-float sm:p-8">
              <p className="relative text-xs font-semibold text-cream/60">Techcomfest 2027 · {t('Web App · Sub-theme 3', 'Web App · Sub-tema 3')}</p>
              <h3 className="relative mt-2 font-serif text-[28px] leading-tight">Smart Lifestyle &amp; Digital Wellbeing</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-cream/70">
                {t('Web solutions for productivity and everyday quality of life. Here is how Lumify answers each focus.', 'Solusi web untuk produktivitas dan kualitas hidup sehari-hari. Begini Lumify menjawab tiap fokusnya.')}
              </p>
              <ul className="relative mt-6 space-y-4">
                {themeFit.map((row) => (
                  <li key={row.focus.en} className="rounded-2xl border border-cream/15 bg-cream/[0.06] p-4">
                    <p className="font-semibold">{t(row.focus)}</p>
                    <p className="mt-0.5 text-sm text-cream/70">{t(row.how)}</p>
                    <p className="mt-3 flex flex-wrap gap-1.5">
                      {row.features.map((id) => (
                        <span key={id} className="rounded-full bg-cream/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#EFC08A]">{name(id)}</span>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        </div>
      </div>
    </Chapter>
  )
}

/* =============================== 09 · Closing =============================== */

const before: Text[] = [
  { en: 'Carrying it alone, afraid of being judged', id: 'Menanggungnya sendiri, takut dihakimi' },
  { en: 'Scrolling until 2 a.m.', id: 'Scrolling sampai pukul 02.00' },
  { en: 'Help felt expensive and far away', id: 'Bantuan terasa mahal dan jauh' },
  { en: 'Stress noticed only after a breakdown', id: 'Stres baru disadari setelah tumbang' },
  { en: 'No one to call at night', id: 'Tidak ada yang bisa dihubungi di malam hari' },
]

const after: Text[] = [
  { en: 'A safe space at 2 a.m., by voice or text', id: 'Ruang aman pukul 02.00, lewat suara atau teks' },
  { en: 'Focus sessions instead of doomscrolling', id: 'Sesi fokus, bukan doomscrolling' },
  { en: 'Mood patterns she can see and act on', id: 'Pola mood yang bisa dia lihat dan tindak lanjuti' },
  { en: 'Her mother knows only what she chooses to share', id: 'Ibunya hanya tahu apa yang dia pilih untuk dibagikan' },
  { en: 'A clear path to a counsellor when she is ready', id: 'Jalan jelas ke konselor saat dia siap' },
]

const sources: string[] = [
  'I-NAMHS (Indonesia National Adolescent Mental Health Survey), 2022: 1 in 3 adolescents with a mental health problem; 2.6% accessed services.',
  'Kementerian Kesehatan RI, Cek Kesehatan Gratis (CKG), 2025: 363,362 adolescents with depressive symptoms.',
  'Kementerian Kesehatan RI, 2025: 40% of people with disabilities experience mental health problems.',
  'APJII, 2025: 80.66% internet penetration, about 229 million users.',
  'DataReportal, Digital 2025: Indonesia, average daily internet time of 7 h 22 m.',
  'WHO & ILO, 2022: 12 billion working days lost each year to depression and anxiety.',
  'WHO, 2025: Rp100 trillion yearly productivity loss in Indonesia from depression and mental health problems (as cited in the Lumify proposal).',
  'PMC, 2025: psychologist consultation fees of Rp300,000 to Rp1,000,000 per session.',
  'Inkster, B., et al., 2018: AI and app-based mental health support (paraphrased).',
  'Lumify team survey, 2026: online questionnaire, N = 55 (38 Gen Z, 12 Millennials, 5 Gen X), plus user interviews. Joy is a composite persona built from these interviews.',
  'WHO-5 Wellbeing Index: World Health Organization. Lumify is not a medical device and does not diagnose.',
]

export function ClosingChapter() {
  const { t } = useLang()
  const { open, busy } = useOpenFeature()
  return (
    <Chapter id="closing" className="overflow-hidden py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal className="mx-auto max-w-3xl text-center">
          <Title>
            {t('Joy, with Lumify: ', 'Joy, bersama Lumify: ')}
            <Glow>{t('no longer alone.', 'tidak lagi sendirian.')}</Glow>
          </Title>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-[28px] border border-line bg-muted/50 p-6 sm:p-8">
              <p className="text-sm font-semibold text-ink-muted">{t('Before Lumify', 'Sebelum Lumify')}</p>
              <ul className="mt-5 space-y-3.5">
                {before.map((item) => (
                  <li key={item.en} className="flex gap-3 text-[15px] text-ink-secondary">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                    {t(item)}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="relative h-full overflow-hidden rounded-[28px] border border-sage/40 bg-gradient-to-br from-sage-soft via-surface to-apricot-50 p-6 shadow-lift sm:p-8">
              <LumifyBear pose="happy" className="absolute -right-3 -top-2 w-24 opacity-90 sm:w-28" />
              <p className="text-sm font-semibold text-sage-deep">{t('With Lumify', 'Bersama Lumify')}</p>
              <ul className="mt-5 space-y-3.5">
                {after.map((item) => (
                  <li key={item.en} className="flex gap-3 pr-16 text-[15px] font-medium text-brown-dark sm:pr-20">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {t(item)}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal delay={80}>
          <figure className="mx-auto mt-20 max-w-4xl text-center">
            <blockquote className="font-serif text-[28px] leading-snug text-brown-dark sm:text-[40px]">
              {t(
                'We don’t just build technology for mental health. We create a safe space where every soul, including those with disabilities, ',
                'Kami tidak sekadar membangun teknologi untuk kesehatan mental. Kami menciptakan ruang aman di mana setiap jiwa, termasuk penyandang disabilitas, ',
              )}
              <Glow>{t('feels heard, held, and ready to shape Indonesia Emas 2045.', 'merasa didengar, dipeluk, dan siap membentuk Indonesia Emas 2045.')}</Glow>
            </blockquote>
            <figcaption className="mt-6 text-sm text-ink-muted">{t('The Lumify team', 'Tim Lumify')}</figcaption>
          </figure>
        </Reveal>

        <Reveal delay={100}>
          <div className="mx-auto mt-12 flex max-w-xl flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <ButtonLink to="/signup" size="lg" className="group w-full sm:w-auto">
              {t('Start with Lumify', 'Mulai dengan Lumify')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </ButtonLink>
            <button
              type="button"
              onClick={() => void open('/app/user', 'user')}
              disabled={!!busy}
              className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-7 text-[15px] font-semibold text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300 disabled:opacity-70 sm:w-auto"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {t('Try the demo as Nadia', 'Coba demo sebagai Nadia')}
            </button>
          </div>
          <p className="mt-4 text-center text-xs text-ink-muted">
            {t('Nadia is a demo student like Joy, with a month of realistic data. ', 'Nadia adalah mahasiswi demo seperti Joy, dengan data sebulan yang realistis. ')}
            <Link to="/" className="font-semibold text-brown underline-offset-2 hover:underline">{t('Back to the home page', 'Kembali ke beranda')}</Link>
          </p>
        </Reveal>

        <details className="group mx-auto mt-20 max-w-4xl rounded-2xl border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-brown-dark [&::-webkit-details-marker]:hidden">
            {t('Sources & notes', 'Sumber & catatan')} <span className="text-ink-muted">({sources.length})</span>
            <ArrowRight className="ml-auto h-4 w-4 text-ink-muted transition-transform group-open:rotate-90" aria-hidden="true" />
          </summary>
          <ol className="list-decimal space-y-2 px-10 pb-6 text-xs leading-relaxed text-ink-secondary">
            {sources.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="px-5 pb-5 text-xs text-ink-muted">
            {t(
              'Lumify is an emotional support companion, not a medical device or a crisis service. In an emergency in Indonesia, call 112 or SEJIWA 119 ext. 8.',
              'Lumify adalah teman pendukung emosional, bukan alat medis atau layanan krisis. Dalam keadaan darurat di Indonesia, hubungi 112 atau SEJIWA 119 ext. 8.',
            )}
          </p>
        </details>
      </div>
    </Chapter>
  )
}
