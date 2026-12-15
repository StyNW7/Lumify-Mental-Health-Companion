import { ArrowRight, BatteryLow, Clock3, EyeOff, Moon, UserX, Wallet } from 'lucide-react'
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
      en: 'Daily mood check-in and the WHO-5 wellbeing check catch strain early.',
      id: 'Check-in mood harian dan cek kesejahteraan WHO-5 menangkap tekanan sejak dini.',
    },
    stages: ['Detect'],
  },
  {
    icon: Moon,
    problem: { en: 'Screen overload hurts sleep and focus', id: 'Kelebihan layar merusak tidur dan fokus' },
    solution: {
      en: 'Digital Balance check, focus sessions with mindful breaks, and a wind-down routine.',
      id: 'Cek Keseimbangan Digital, sesi fokus dengan jeda sadar, dan rutinitas sebelum tidur.',
    },
    stages: ['Detect', 'Support'],
  },
  {
    icon: UserX,
    problem: { en: 'Feeling alone, especially at night', id: 'Merasa sendirian, terutama di malam hari' },
    solution: {
      en: 'Talk to Lumify any time, by voice or text, plus the huggable Companion.',
      id: 'Ngobrol dengan Lumify kapan saja, lewat suara atau teks, ditambah Companion yang bisa dipeluk.',
    },
    stages: ['Support'],
  },
  {
    icon: Clock3,
    problem: { en: 'Problems are noticed too late', id: 'Masalah baru disadari saat sudah berat' },
    solution: {
      en: 'Weekly insights show your trend and suggest the next small step.',
      id: 'Wawasan mingguan menunjukkan trenmu dan menyarankan langkah kecil berikutnya.',
    },
    stages: ['Detect', 'Grow'],
  },
  {
    icon: Wallet,
    problem: { en: 'Help feels costly and stigmatised', id: 'Bantuan terasa mahal dan penuh stigma' },
    solution: {
      en: 'Free and private, with a clear path to your Circle of Trust and real professionals.',
      id: 'Gratis dan privat, dengan jalur jelas ke Lingkar Kepercayaan dan tenaga profesional.',
    },
    stages: ['Grow'],
  },
  {
    icon: EyeOff,
    problem: { en: 'Most apps are not built for everyone', id: 'Banyak aplikasi tidak ramah untuk semua' },
    solution: {
      en: 'Voice mode, larger text, high contrast, dark mode, and two languages.',
      id: 'Mode suara, teks besar, kontras tinggi, mode gelap, dan dua bahasa.',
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
            eyebrow={t('Problem → Solution', 'Masalah → Solusi')}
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
              <div className="group grid items-center gap-3 rounded-3xl border border-line bg-surface p-4 shadow-card transition-all duration-300 ease-lumify hover:-translate-y-0.5 hover:border-apricot-200 hover:shadow-lift sm:p-5 md:grid-cols-[1fr_auto_1.25fr] md:gap-5">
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
                <p className="font-serif text-[34px] leading-none text-gradient-warm">{t(item.value)}</p>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{t(item.label)}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
