import {
  Activity,
  Bell,
  BookOpenText,
  ClipboardCheck,
  Cpu,
  GraduationCap,
  Map as MapIcon,
  LayoutDashboard,
  LifeBuoy,
  Sun,
  LockKeyhole,
  MessagesSquare,
  Mic,
  NotebookPen,
  Settings,
  Sparkles,
  Stethoscope,
  Timer,
  TrendingUp,
  Users,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Text } from '../../i18n'

export type NavGroup = 'Detect' | 'Support' | 'Grow' | 'Account'

export interface NavItem {
  to: string
  label: Text
  icon: LucideIcon
  end?: boolean
  /** Section heading, following the Lumify Detect → Support → Grow framework. */
  group?: NavGroup
  /** Mobile bar only: shown as the raised centre button with the Lumify bear. */
  featured?: boolean
}

export const groupLabels: Record<NavGroup, Text> = {
  Detect: { en: 'Detect', id: 'Detect · Kenali' },
  Support: { en: 'Support', id: 'Support · Dukung' },
  Grow: { en: 'Grow', id: 'Grow · Bertumbuh' },
  Account: { en: 'Account', id: 'Akun' },
}

export const userNav: NavItem[] = [
  { to: '/app/user', label: { en: 'Overview', id: 'Ringkasan' }, icon: LayoutDashboard, end: true },
  { to: '/app/user/mood', label: { en: 'Mood Check-in', id: 'Check-in Suasana Hati' }, icon: TrendingUp, group: 'Detect' },
  { to: '/app/user/check', label: { en: 'Wellbeing Check', id: 'Cek Kesejahteraan' }, icon: ClipboardCheck, group: 'Detect' },
  { to: '/app/user/journal', label: { en: 'Journal', id: 'Jurnal' }, icon: NotebookPen, group: 'Detect' },
  { to: '/app/user/lumify', label: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' }, icon: Mic, group: 'Support' },
  { to: '/app/user/device', label: { en: 'Lumify Companion', id: 'Lumify Companion' }, icon: Cpu, group: 'Support' },
  { to: '/app/user/focus', label: { en: 'Focus Timer', id: 'Timer Fokus' }, icon: Timer, group: 'Support' },
  { to: '/app/user/toolkit', label: { en: 'Grounding & Breathing', id: 'Grounding & Napas' }, icon: Wind, group: 'Support' },
  { to: '/app/user/motivation', label: { en: 'Daily Motivation', id: 'Motivasi Harian' }, icon: Sun, group: 'Support' },
  { to: '/app/user/circle', label: { en: 'Circle of Trust', id: 'Lingkar Kepercayaan' }, icon: Users, group: 'Support' },
  { to: '/app/user/sos', label: { en: 'SOS Help', id: 'Bantuan SOS' }, icon: LifeBuoy, group: 'Support' },
  { to: '/app/user/community', label: { en: 'Community', id: 'Komunitas' }, icon: MessagesSquare, group: 'Grow' },
  { to: '/app/user/moodmap', label: { en: 'MoodMap Indonesia', id: 'MoodMap Indonesia' }, icon: MapIcon, group: 'Grow' },
  { to: '/app/user/learn', label: { en: 'Learn', id: 'Edukasi' }, icon: GraduationCap, group: 'Grow' },
  { to: '/app/user/support', label: { en: 'Professional Support', id: 'Bantuan Profesional' }, icon: Stethoscope, group: 'Grow' },
  { to: '/app/user/personalization', label: { en: 'Personalization', id: 'Personalisasi' }, icon: Sparkles, group: 'Account' },
  { to: '/app/user/privacy', label: { en: 'Privacy', id: 'Privasi' }, icon: LockKeyhole, group: 'Account' },
  { to: '/app/user/settings', label: { en: 'Settings', id: 'Pengaturan' }, icon: Settings, group: 'Account' },
]

export const guardianNav: NavItem[] = [
  { to: '/app/guardian', label: { en: 'Wellbeing & Trends', id: 'Kesejahteraan & Tren' }, icon: Activity, end: true },
  { to: '/app/guardian/alerts', label: { en: 'Safety Alerts', id: 'Peringatan Keamanan' }, icon: Bell },
  { to: '/app/guardian/coach', label: { en: 'Parent Coach', id: 'Panduan Pendamping' }, icon: BookOpenText },
  { to: '/app/guardian/settings', label: { en: 'Settings', id: 'Pengaturan' }, icon: Settings },
]

/** Mobile bottom navigation keeps at most five destinations. */
export const userMobileNav: NavItem[] = [
  { to: '/app/user', label: { en: 'Home', id: 'Beranda' }, icon: LayoutDashboard, end: true },
  { to: '/app/user/mood', label: { en: 'Mood', id: 'Mood' }, icon: TrendingUp },
  { to: '/app/user/lumify', label: { en: 'Lumify', id: 'Lumify' }, icon: Mic, featured: true },
  { to: '/app/user/focus', label: { en: 'Focus', id: 'Fokus' }, icon: Timer },
]

export const guardianMobileNav: NavItem[] = [
  { to: '/app/guardian', label: { en: 'Home', id: 'Beranda' }, icon: LayoutDashboard, end: true },
  { to: '/app/guardian/alerts', label: { en: 'Alerts', id: 'Peringatan' }, icon: Bell },
  { to: '/app/guardian/coach', label: { en: 'Coach', id: 'Panduan' }, icon: BookOpenText },
]
