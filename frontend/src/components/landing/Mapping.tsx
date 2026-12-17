import { ArrowRight, BatteryLow, Clock3, EyeOff, Moon, PenLine, UserX, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Reveal, SectionHeading } from '../ui/Brand'
import { cn } from '../../lib/cn'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

type Stage = 'Detect' | 'Support' | 'Grow'

const stageTone: Record<Stage, string> = {
  Detect: 'bg-cream text-brown-700 border-brown-200',
  Support: 'bg-apricot-50 text-apricot-700 border-apricot-200',
  Grow: 'bg-sage-soft text-sage-deep border-sage/30',
}

const rows: { icon: LucideIcon; problem: Text; solution: Text; stages: Stage[] }[] = [
  {
    icon: BatteryLow,
    problem: { en: 'Stress and burnout from an always-on life', id: 'Stres dan burnout karena hidup yang selalu "on"' },
    solution: {
      en: 'Daily mood check-ins and the WHO-5 wellbeing check catch strain early.',
      id: 'Check-in mood harian dan cek kesejahteraan WHO-5 menangkap tekanan sejak dini.',
    },
    stages: ['Detect'],
  },
  {
    icon: PenLine,
    problem: { en: 'Hard to put feelings into words', id: 'Sulit mengungkapkan perasaan lewat kata' },
    solution: {
      en: 'A private journal with gentle prompts, mood tags and themes you can spot over time.',
      id: 'Jurnal privat dengan pemantik, tag mood, dan tema yang terlihat seiring waktu.',
    },
    stages: ['Detect'],
  },
  {
    icon: Moon,
    problem: { en: 'Screen overload hurts sleep and focus', id: 'Kelebihan layar merusak tidur dan fokus' },
    solution: {
      en: 'Digital Balance check, a full-screen Pomodoro timer with real breaks, and a digital sunset.',
      id: 'Cek Keseimbangan Digital, timer Pomodoro layar penuh dengan jeda sungguhan, dan digital sunset.',
    },
    stages: ['Detect', 'Support'],
  },
  {
    icon: UserX,
    problem: { en: 'Feeling alone, especially at night', id: 'Merasa sendirian, terutama di malam hari' },
    solution: {
      en: 'Talk to Lumify by voice or text, hug the AIoT Companion, and see on the MoodMap that others feel it too.',
      id: 'Ngobrol dengan Lumify lewat suara atau teks, peluk Companion AIoT, dan lihat di MoodMap bahwa orang lain juga merasakannya.',
    },
    stages: ['Support', 'Grow'],
  },
  {
    icon: Clock3,
    problem: { en: 'Problems are noticed too late', id: 'Masalah baru disadari saat sudah berat' },
    solution: {
      en: 'Trends and early warnings turn into a wellbeing report you can bring to a counsellor.',
      id: 'Tren dan peringatan dini menjadi laporan kesejahteraan yang bisa dibawa ke konselor.',
    },
    stages: ['Detect', 'Grow'],
  },
  {
    icon: Wallet,
    problem: { en: 'Help feels costly and stigmatised', id: 'Bantuan terasa mahal dan penuh stigma' },
    solution: {
      en: 'Free and private, with anonymous peer rooms, short lessons, and a clear path to Indonesian services.',
      id: 'Gratis dan privat, dengan ruang sebaya anonim, bacaan singkat, dan jalur jelas ke layanan di Indonesia.',
    },
    stages: ['Grow'],
  },
  {
    icon: EyeOff,
    problem: { en: 'Most apps are not built for everyone', id: 'Banyak aplikasi tidak ramah untuk semua' },
    solution: {
      en: 'Voice mode, a screen-free Companion, larger text, high contrast, dark mode and two languages.',
      id: 'Mode suara, Companion tanpa layar, teks besar, kontras tinggi, mode gelap, dan dua bahasa.',
    },
    stages: ['Support', 'Grow'],
  },
]

const impact: { value: Text; label: Text }[] = [
  { value: { en: '2 min', id: '2 mnt' }, label: { en: 'to check in and see how you are', id: 'untuk check-in dan tahu kondisimu' } },
  { value: { en: '24/7', id: '24/7' }, label: { en: 'someone to talk to, day and night', id: 'teman bicara, siang dan malam' } },
  { value: { en: '0 ads', id: '0 iklan' }, label: { en: 'your data is never sold', id: 'datamu tidak pernah dijual' } },
]

export function SolutionMapSection() {
  const { t } = useLang()
  return (
    <section id="solution" className="scroll-mt-[72px] bg-cream/60 py-20 lg:py-28">
      <div className="container-lumify">
        <Reveal>
          <SectionHeading
            align="center"
            title={t('Every problem has a Lumify answer.', 'Setiap masalah punya jawaban di Lumify.')}
            description={t(
              'Built for Sub-theme 3, Smart Lifestyle & Digital Wellbeing, and SDG 3.4: promote mental health and wellbeing.',
              'Dirancang untuk Sub-tema 3, Smart Lifestyle & Digital Wellbeing, dan SDG 3.4: meningkatkan kesehatan mental dan kesejahteraan.',
            )}
          />
        </Reveal>

        <ul className="mx-auto mt-12 grid max-w-5xl gap-3">
          {rows.map((row, index) => (
            <Reveal as="li" key={row.problem.en} delay={index * 60}>
              <div className="group grid items-center gap-3 rounded-3xl border border-line bg-surface p-4 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-0.5 hover:border-apricot-200 hover:shadow-lift sm:p-5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)] md:gap-5">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta-dark">
                    <row.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-[15px] font-semibold leading-snug text-brown-dark">{t(row.problem)}</p>
                </div>
                <ArrowRight
                  className="hidden h-5 w-5 text-apricot transition-transform duration-300 group-hover:translate-x-1 md:block"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-2 border-t border-line/70 pt-3 sm:flex-row sm:items-center sm:justify-between md:border-t-0 md:pt-0">
                  <p className="text-sm leading-relaxed text-ink-secondary">{t(row.solution)}</p>
                  <span className="flex shrink-0 gap-1.5">
                    {row.stages.map((stage) => (
                      <span key={stage} className={cn('rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', stageTone[stage])}>
                        {stage}
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal delay={120}>
          <ul className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-3">
            {impact.map((item) => (
              <li key={item.value.en} className="rounded-3xl border border-line bg-surface px-5 py-5 text-center shadow-card">
                <p className="font-serif text-[34px] leading-none text-apricot-700">{t(item.value)}</p>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{t(item.label)}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
