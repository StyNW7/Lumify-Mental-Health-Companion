import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { PhoneBear } from '../../components/ui/PhoneBear'
import { MeditatingBear } from '../../components/ui/MeditatingBear'
import type { BearPose } from '../../components/ui/LumifyBear'
import { groupLabels, guardianMobileNav, guardianNav, userMobileNav, userNav } from '../../components/dashboard/navConfig'
import type { NavItem } from '../../components/dashboard/navConfig'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { prefersReducedMotion } from '../../lib/smoothScroll'
import { breakpoints, useMediaQuery } from '../../lib/useMediaQuery'

/** A bear pose and a one-line pitch for each destination, keyed by its last path segment. */
const cards: Record<string, { pose: BearPose; art?: 'phone-chat' | 'meditate' | 'sparkles' | 'lock' | 'gears' | 'questions' | 'learning' | 'pins' | 'ripples' | 'hearts' | 'sunshine' | 'signal'; blurb: Text }> = {
  device: { pose: 'wave', art: 'signal', blurb: { en: 'Pair and check on your Lumify plush companion.', id: 'Hubungkan dan cek boneka Lumify Companion-mu.' } },
  toolkit: { pose: 'front', art: 'meditate', blurb: { en: 'Short breathing and grounding exercises to settle down.', id: 'Latihan napas dan grounding singkat untuk menenangkan diri.' } },
  motivation: { pose: 'excited', art: 'sunshine', blurb: { en: 'A kind note for today, and a few more when you need them.', id: 'Catatan baik untuk hari ini, dan lainnya saat kamu butuh.' } },
  circle: { pose: 'love', art: 'hearts', blurb: { en: 'The people you trust, ready when you want to reach out.', id: 'Orang-orang terpercaya, siap saat kamu ingin menghubungi.' } },
  sos: { pose: 'welcome', art: 'ripples', blurb: { en: 'Help right now: hotlines, steps and your trusted people.', id: 'Bantuan sekarang: hotline, langkah, dan orang terpercayamu.' } },
  community: { pose: 'front', art: 'phone-chat', blurb: { en: 'Stories and support from people who get it.', id: 'Cerita dan dukungan dari orang-orang yang memahami.' } },
  moodmap: { pose: 'walking', art: 'pins', blurb: { en: 'How Indonesia is feeling, shared anonymously.', id: 'Perasaan Indonesia hari ini, dibagikan secara anonim.' } },
  learn: { pose: 'reading', art: 'learning', blurb: { en: 'Bite-size reads on stress, sleep and screen habits.', id: 'Bacaan singkat soal stres, tidur, dan kebiasaan layar.' } },
  support: { pose: 'thinking', art: 'questions', blurb: { en: 'Find a counsellor or psychologist near you.', id: 'Temukan konselor atau psikolog di dekatmu.' } },
  personalization: { pose: 'threeQuarter', art: 'sparkles', blurb: { en: 'Choose how Lumify talks to you and what it remembers.', id: 'Pilih cara Lumify bicara dan apa yang diingatnya.' } },
  privacy: { pose: 'back', art: 'lock', blurb: { en: 'See and control what is stored and shared.', id: 'Lihat dan atur apa yang disimpan dan dibagikan.' } },
  settings: { pose: 'working', art: 'gears', blurb: { en: 'Account, notifications and app preferences.', id: 'Akun, notifikasi, dan preferensi aplikasi.' } },
  alerts: { pose: 'surprised', blurb: { en: 'Safety signals you have been asked to watch for.', id: 'Sinyal keselamatan yang perlu kamu perhatikan.' } },
  coach: { pose: 'reading', blurb: { en: 'Short guides for listening and supporting.', id: 'Panduan singkat untuk mendengar dan mendukung.' } },
}

/** Soft card backgrounds, cycled so neighbouring cards differ. */
const tints = [
  'from-apricot-100 via-apricot-50 to-surface',
  'from-sage-soft via-cream-tint to-surface',
  'from-custard-soft via-cream to-surface',
  'from-terracotta-soft/70 via-apricot-50 to-surface',
]

/** Poses that read too large at full height get a little less room. */
const smaller: Partial<Record<BearPose, string>> = { sleeping: 'h-[62%]', welcome: 'h-[92%]' }

/** Little four-point stars that twinkle around a bear. */
const stars = [
  { pos: 'left-[12%] top-[16%]', size: 'h-6 w-6', color: 'text-custard-deep', delay: '0s' },
  { pos: 'right-[14%] top-[6%]', size: 'h-5 w-5', color: 'text-apricot', delay: '0.5s' },
  { pos: 'right-[8%] top-[46%]', size: 'h-7 w-7', color: 'text-custard-deep', delay: '1.1s' },
  { pos: 'left-[8%] top-[54%]', size: 'h-4 w-4', color: 'text-apricot', delay: '0.8s' },
  { pos: 'left-[26%] top-[0%]', size: 'h-3.5 w-3.5', color: 'text-apricot-600', delay: '1.5s' },
  { pos: 'right-[26%] top-[74%]', size: 'h-4 w-4', color: 'text-custard-deep', delay: '0.3s' },
]

function Sparkles() {
  return (
    <>
      {stars.map((star) => (
        <svg
          key={star.pos}
          viewBox="0 0 24 24"
          aria-hidden="true"
          style={{ animationDelay: star.delay }}
          className={cn('star-twinkle pointer-events-none absolute fill-current', star.pos, star.size, star.color)}
        >
          <path d="M12 0C12.8 7.2 16.8 11.2 24 12C16.8 12.8 12.8 16.8 12 24C11.2 16.8 7.2 12.8 0 12C7.2 11.2 11.2 7.2 12 0Z" />
        </svg>
      ))}
    </>
  )
}

/** A key that turns while a padlock beside the bear clicks shut, then opens again. */
function LockAndKey() {
  return (
    <>
      <svg
        viewBox="0 0 40 20"
        aria-hidden="true"
        className="key-turn pointer-events-none absolute left-[6%] top-[34%] w-[22%] max-w-[64px]"
      >
        <circle cx="9" cy="10" r="7" fill="#F3C969" stroke="#8A5A2B" strokeWidth="1.6" />
        <circle cx="9" cy="10" r="2.6" fill="#FFF8EC" stroke="#8A5A2B" strokeWidth="1.2" />
        <path d="M16 8.5H36V11.5H33V15H30V11.5H27V14H24V11.5H16Z" fill="#F3C969" stroke="#8A5A2B" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <svg
        viewBox="0 0 32 40"
        aria-hidden="true"
        className="pointer-events-none absolute right-[7%] top-[26%] w-[20%] max-w-[56px] overflow-visible"
      >
        <path
          className="lock-shackle"
          d="M9 18V11C9 7 12 4 16 4C20 4 23 7 23 11V18"
          fill="none"
          stroke="#8A5A2B"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <rect x="4" y="17" width="24" height="20" rx="5" fill="#E9A27A" stroke="#8A5A2B" strokeWidth="1.6" />
        <circle cx="16" cy="25.5" r="2.6" fill="#8A5A2B" />
        <path d="M14.8 26.5H17.2L17.8 31.5H14.2Z" fill="#8A5A2B" />
        <g className="lock-click" fill="#F3C969">
          <path d="M2 6L4 9M30 6L28 9M16 -2V1.5" stroke="#F3C969" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </svg>
    </>
  )
}

/** One cog: eight teeth around a ring, drawn in a 40x40 box. */
function Gear({ className, fill }: { className: string; fill: string }) {
  const teeth = Array.from({ length: 8 }, (_, k) => k * 45)
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn('pointer-events-none absolute', className)}>
      <g stroke="#8A5A2B" strokeWidth="1.4" strokeLinejoin="round" fill={fill}>
        {teeth.map((deg) => (
          <rect key={deg} x="16.5" y="1.5" width="7" height="8" rx="1.5" transform={`rotate(${deg} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="13" />
      </g>
      <circle cx="20" cy="20" r="5" fill="#FFF8EC" stroke="#8A5A2B" strokeWidth="1.4" />
    </svg>
  )
}

/** Two cogs turning against each other beside the Settings bear. */
function Gears() {
  return (
    <>
      <Gear className="gear-spin right-[1%] top-[14%] w-[22%] max-w-[58px]" fill="#E9A27A" />
      <Gear className="gear-spin-reverse right-[18%] top-[-2%] w-[13%] max-w-[34px]" fill="#F3C969" />
      <Gear className="gear-spin-reverse left-[6%] top-[22%] w-[13%] max-w-[34px]" fill="#F3C969" />
    </>
  )
}

/** Question marks popping up one after another around the thinking bear. */
const questionMarks = [
  { pos: 'left-[14%] top-[22%]', size: 'text-2xl', color: 'text-apricot', delay: '0s' },
  { pos: 'right-[12%] top-[34%]', size: 'text-3xl', color: 'text-brown-soft', delay: '0.7s' },
  { pos: 'left-[22%] top-[-2%]', size: 'text-lg', color: 'text-custard-deep', delay: '1.4s' },
  { pos: 'right-[24%] top-[60%]', size: 'text-xl', color: 'text-apricot-600', delay: '2.1s' },
]

function QuestionMarks() {
  return (
    <>
      {questionMarks.map((mark) => (
        <span
          key={mark.pos}
          aria-hidden="true"
          style={{ animationDelay: mark.delay }}
          className={cn('question-pop pointer-events-none absolute font-serif font-bold leading-none', mark.pos, mark.size, mark.color)}
        >
          ?
        </span>
      ))}
    </>
  )
}

/** A light bulb that glows "aha" while letters drift up out of the book. */
const letters = [
  { char: 'A', pos: 'left-[12%] top-[58%]', color: 'text-apricot', delay: '0s' },
  { char: 'b', pos: 'left-[22%] top-[66%]', color: 'text-sage-deep', delay: '0.9s' },
  { char: '+', pos: 'right-[12%] top-[60%]', color: 'text-custard-deep', delay: '1.8s' },
  { char: '✎', pos: 'right-[22%] top-[70%]', color: 'text-brown-soft', delay: '2.6s' },
]

function Learning() {
  return (
    <>
      <svg viewBox="0 0 32 40" aria-hidden="true" className="pointer-events-none absolute right-[10%] top-[2%] w-[16%] max-w-[44px] overflow-visible">
        <g className="bulb-rays" stroke="#F3C969" strokeWidth="2.2" strokeLinecap="round">
          <path d="M16 -4V-0.5M3 2L5.5 4.5M29 2L26.5 4.5M-2 14H1.5M30.5 14H34" />
        </g>
        <path
          className="bulb-glow"
          d="M16 4C9.9 4 5 8.6 5 14.3C5 18.2 7.2 21 9.6 23.2C10.8 24.3 11.5 25.6 11.5 27V28H20.5V27C20.5 25.6 21.2 24.3 22.4 23.2C24.8 21 27 18.2 27 14.3C27 8.6 22.1 4 16 4Z"
          stroke="#8A5A2B"
          strokeWidth="1.6"
        />
        <path d="M12.5 13.5L16 18L19.5 13.5" fill="none" stroke="#8A5A2B" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="11.5" y="28" width="9" height="3.4" rx="1" fill="#C9B79C" stroke="#8A5A2B" strokeWidth="1.2" />
        <rect x="12.5" y="31.4" width="7" height="3.2" rx="1.4" fill="#C9B79C" stroke="#8A5A2B" strokeWidth="1.2" />
      </svg>
      {letters.map((letter) => (
        <span
          key={letter.char}
          aria-hidden="true"
          style={{ animationDelay: letter.delay }}
          className={cn('letter-rise pointer-events-none absolute font-serif text-lg font-bold leading-none', letter.pos, letter.color)}
        >
          {letter.char}
        </span>
      ))}
    </>
  )
}

/** MoodMap: mood-coloured map pins that drop in and bounce. */
const pins = [
  { pos: 'left-[8%] top-[30%]', color: '#E9A27A', delay: '0s' },
  { pos: 'right-[10%] top-[18%]', color: '#8FAE7E', delay: '0.6s' },
  { pos: 'right-[4%] top-[58%]', color: '#F3C969', delay: '1.2s' },
  { pos: 'left-[18%] top-[2%]', color: '#EFA59A', delay: '1.8s' },
]

function Pins() {
  return (
    <>
      {pins.map((pin) => (
        <svg
          key={pin.pos}
          viewBox="0 0 24 32"
          aria-hidden="true"
          style={{ animationDelay: pin.delay }}
          className={cn('pin-drop pointer-events-none absolute w-[9%] max-w-[26px]', pin.pos)}
        >
          <path d="M12 1C6 1 1.5 5.5 1.5 11.3C1.5 18.8 12 30.5 12 30.5S22.5 18.8 22.5 11.3C22.5 5.5 18 1 12 1Z" fill={pin.color} stroke="#8A5A2B" strokeWidth="1.5" />
          <circle cx="12" cy="11" r="3.8" fill="#FFF8EC" />
        </svg>
      ))}
    </>
  )
}

/** SOS: calm rings spreading out from behind the bear, like "help is reaching you". */
function Ripples() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
      {['0s', '1s', '2s'].map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: delay }}
          className="sos-ripple absolute aspect-square w-[62%] rounded-full border-2 border-terracotta/50 bg-terracotta/5"
        />
      ))}
    </span>
  )
}

/** Circle of Trust: little hearts drifting up around the bear. */
const floatHearts = [
  { pos: 'left-[12%] top-[50%]', size: 'text-lg', delay: '0s' },
  { pos: 'right-[12%] top-[44%]', size: 'text-xl', delay: '0.8s' },
  { pos: 'left-[24%] top-[30%]', size: 'text-sm', delay: '1.6s' },
  { pos: 'right-[22%] top-[64%]', size: 'text-base', delay: '2.4s' },
]

function Hearts() {
  return (
    <>
      {floatHearts.map((heart) => (
        <span
          key={heart.pos}
          aria-hidden="true"
          style={{ animationDelay: heart.delay }}
          className={cn('heart-drift pointer-events-none absolute leading-none text-terracotta', heart.pos, heart.size)}
        >
          ♥
        </span>
      ))}
    </>
  )
}

/** Daily Motivation: a slowly turning sun and confetti falling around the cheering bear. */
const confetti = [
  { pos: 'left-[10%]', color: 'bg-apricot', delay: '0s', shape: 'h-2 w-1 rounded-sm' },
  { pos: 'left-[24%]', color: 'bg-sage', delay: '0.7s', shape: 'h-1.5 w-1.5 rounded-full' },
  { pos: 'right-[26%]', color: 'bg-terracotta', delay: '1.3s', shape: 'h-2 w-1 rounded-sm' },
  { pos: 'right-[12%]', color: 'bg-custard-deep', delay: '0.35s', shape: 'h-1.5 w-1.5 rounded-full' },
  { pos: 'left-[40%]', color: 'bg-custard-deep', delay: '1.9s', shape: 'h-2 w-1 rounded-sm' },
  { pos: 'right-[40%]', color: 'bg-apricot', delay: '2.4s', shape: 'h-1.5 w-1.5 rounded-full' },
]

function Sunshine() {
  return (
    <>
      <svg viewBox="0 0 40 40" aria-hidden="true" className="sun-spin pointer-events-none absolute right-[4%] top-[0%] w-[18%] max-w-[50px]">
        <g stroke="#F3C969" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, k) => (
            <path key={k} d="M20 2V7" transform={`rotate(${k * 45} 20 20)`} />
          ))}
        </g>
        <circle cx="20" cy="20" r="9" fill="#F8D77E" stroke="#E0A93E" strokeWidth="1.5" />
      </svg>
      {confetti.map((bit) => (
        <span
          key={bit.pos}
          aria-hidden="true"
          style={{ animationDelay: bit.delay }}
          className={cn('confetti-fall pointer-events-none absolute top-0', bit.pos, bit.color, bit.shape)}
        />
      ))}
    </>
  )
}

/** Grounding: a soft circle that breathes in and out behind the meditating bear, and leaves drifting by. */
function Breathe() {
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
        <span className="breathe-circle aspect-square w-[74%] rounded-full bg-sage/20 ring-8 ring-sage/10" />
      </span>
      {[
        { pos: 'left-[8%] top-[18%]', delay: '0s' },
        { pos: 'right-[10%] top-[30%]', delay: '1.6s' },
        { pos: 'left-[16%] top-[56%]', delay: '3.2s' },
      ].map((leaf) => (
        <svg
          key={leaf.pos}
          viewBox="0 0 20 20"
          aria-hidden="true"
          style={{ animationDelay: leaf.delay }}
          className={cn('leaf-drift pointer-events-none absolute w-[8%] max-w-[22px]', leaf.pos)}
        >
          <path d="M3 17C3 8 9 3 17 3C17 11 12 17 3 17Z" fill="#8FAE7E" stroke="#5E7F50" strokeWidth="1.2" />
          <path d="M4 16C8 12 11 9 15 5" fill="none" stroke="#5E7F50" strokeWidth="1" strokeLinecap="round" />
        </svg>
      ))}
    </>
  )
}

/** Lumify Companion: a "hi!" speech bubble popping up beside the waving paw. */
function Signal() {
  return (
    <span
      aria-hidden="true"
      className="hi-pop pointer-events-none absolute right-[6%] top-[8%] rounded-2xl rounded-bl-sm bg-surface px-3 py-1.5 font-serif text-lg font-bold leading-none text-apricot-700 shadow-card"
    >
      hi!
    </span>
  )
}

/** The bear chatting on its phone, with speech bubbles floating beside it. */
function ChatBear() {
  return (
    <span className="relative block h-full aspect-[169/246]">
      <PhoneBear className="block w-full" />
      <span className="bubble-bob absolute -left-[46%] top-[6%] flex items-center gap-0.5 rounded-2xl rounded-br-sm bg-surface px-2.5 py-2 shadow-card">
        <span className="h-1.5 w-1.5 rounded-full bg-brown-soft" />
        <span className="h-1.5 w-1.5 rounded-full bg-brown-soft" />
        <span className="h-1.5 w-1.5 rounded-full bg-brown-soft" />
      </span>
      <span className="bubble-bob absolute -right-[42%] top-[24%] rounded-2xl rounded-bl-sm bg-apricot px-2.5 py-1 text-sm leading-none text-white shadow-card [animation-delay:1.2s]">
        ♥
      </span>
      <span className="bubble-bob absolute -right-[30%] top-[-2%] rounded-2xl rounded-bl-sm bg-sage-soft px-2 py-1 text-[10px] font-semibold text-sage-deep shadow-card [animation-delay:0.6s]">
        hi!
      </span>
    </span>
  )
}

export function MorePage({ role }: { role: 'user' | 'guardian' }) {
  const { t } = useLang()
  const nav = role === 'user' ? userNav : guardianNav
  const mobile = role === 'user' ? userMobileNav : guardianMobileNav
  // Anything already in the bottom bar is one tap away, so it is left out here.
  const items: NavItem[] = nav.filter((item) => !mobile.some((m) => m.to === item.to))

  const scroller = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)

  const step = () => {
    const el = scroller.current
    const card = el?.querySelector<HTMLElement>('[data-card]')
    return card ? card.offsetWidth + 16 : 1
  }
  const go = (i: number) => {
    const next = Math.max(0, Math.min(items.length - 1, i))
    scroller.current?.scrollTo({ left: next * step(), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onScroll = () => setIndex(Math.round(el.scrollLeft / step()))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  // "More" belongs to the phone's bottom bar. On tablets and laptops every
  // destination is already in the sidebar, so this page steps aside.
  const wide = useMediaQuery(breakpoints.md)
  if (wide) return <Navigate to={`/app/${role}`} replace />

  return (
    <>
      <PageHeader
        title={t('More', 'Lainnya')}
        description={t('Everything else Lumify can help with. Swipe or use the arrows.', 'Semua hal lain yang bisa dibantu Lumify. Geser atau pakai panah.')}
      />

      <section aria-roledescription="carousel" aria-label={t('More features', 'Fitur lainnya')} className="relative">
        <div
          ref={scroller}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              go(index + 1)
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault()
              go(index - 1)
            }
          }}
          style={{ '--card': 'min(19rem, 72vw)' } as CSSProperties}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[calc(50%-var(--card)/2)] py-2 focus-visible:outline-none sm:py-4"
        >
          {items.map((item, i) => {
            const key = item.to.split('/').pop() ?? ''
            const card = cards[key] ?? { pose: 'wave' as BearPose, blurb: { en: '', id: '' } }
            const active = i === index
            return (
              <Link
                key={item.to}
                to={item.to}
                data-card
                aria-roledescription="slide"
                aria-label={`${t(item.label)} (${i + 1} / ${items.length})`}
                tabIndex={active ? 0 : -1}
                className={cn(
                  'group flex w-[var(--card)] shrink-0 snap-center flex-col overflow-hidden rounded-[28px] border border-line bg-surface shadow-card transition-all duration-500 ease-lumify focus-visible:ring-2 focus-visible:ring-apricot',
                  active ? 'scale-100 opacity-100 shadow-soft' : 'scale-[0.92] opacity-60',
                )}
              >
                <div className={cn('relative h-52 bg-gradient-to-b sm:h-64', tints[i % tints.length])}>
                  {item.group ? (
                    <span className="absolute left-4 top-4 rounded-full bg-surface/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-secondary">
                      {t(groupLabels[item.group]).split(' · ')[0]}
                    </span>
                  ) : null}
                  {/* Sized by height, below the label, so no bear touches or crosses the top edge. */}
                  <div className="absolute inset-x-4 bottom-3 top-12 isolate flex items-end justify-center transition-transform duration-500 ease-lumify group-hover:-translate-y-1 sm:top-14">
                    {card.art === 'phone-chat' ? (
                      <ChatBear />
                    ) : card.art === 'meditate' ? (
                      <MeditatingBear className="h-full w-auto max-w-full" />
                    ) : (
                      <LumifyBear pose={card.pose} className={cn('w-auto max-w-full', smaller[card.pose] ?? 'h-full')} />
                    )}
                    {card.art === 'sparkles' ? <Sparkles /> : null}
                    {card.art === 'lock' ? <LockAndKey /> : null}
                    {card.art === 'gears' ? <Gears /> : null}
                    {card.art === 'questions' ? <QuestionMarks /> : null}
                    {card.art === 'learning' ? <Learning /> : null}
                    {card.art === 'pins' ? <Pins /> : null}
                    {card.art === 'ripples' ? <Ripples /> : null}
                    {card.art === 'hearts' ? <Hearts /> : null}
                    {card.art === 'sunshine' ? <Sunshine /> : null}
                    {card.art === 'meditate' ? <Breathe /> : null}
                    {card.art === 'signal' ? <Signal /> : null}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <h2 className="font-serif text-[22px] sm:text-[24px] leading-tight text-brown-dark">{t(item.label)}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-secondary">{t(card.blurb)}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-apricot-700">
                    {t('Open', 'Buka')}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

        {/* Round arrows on both sides, as in the sketch */}
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label={t('Previous', 'Sebelumnya')}
          className="absolute left-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-brown-dark shadow-soft transition hover:border-apricot-300 disabled:pointer-events-none disabled:opacity-0 sm:left-2"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === items.length - 1}
          aria-label={t('Next', 'Berikutnya')}
          className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-brown-dark shadow-soft transition hover:border-apricot-300 disabled:pointer-events-none disabled:opacity-0 sm:right-2"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </section>

      {/* Dots */}
      <div className="mt-2 flex flex-wrap justify-center gap-1.5" role="tablist" aria-label={t('Choose a feature', 'Pilih fitur')}>
        {items.map((item, i) => (
          <button
            key={item.to}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={t(item.label)}
            onClick={() => go(i)}
            // A 24px tall hit area around the small visible dot.
            className="group flex h-6 items-center px-0.5"
          >
            <span
              aria-hidden="true"
              className={cn('block h-2 rounded-full transition-all duration-300', i === index ? 'w-6 bg-apricot' : 'w-2 bg-line-strong group-hover:bg-apricot-300')}
            />
          </button>
        ))}
      </div>
    </>
  )
}
