import {
  Activity,
  Bell,
  BookOpenText,
  Cpu,
  LayoutDashboard,
  LifeBuoy,
  MessagesSquare,
  Sun,
  LockKeyhole,
  MessageCircle,
  Mic,
  NotebookPen,
  Settings,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Users,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  /** Optional section heading, following the Lumify Detect → Support → Grow framework. */
  group?: string
}

export const userNav: NavItem[] = [
  { to: '/app/user', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/user/mood', label: 'Mood Check-in', icon: TrendingUp, group: 'Detect' },
  { to: '/app/user/journal', label: 'Journal', icon: NotebookPen, group: 'Detect' },
  { to: '/app/user/lumify', label: 'Talk to Lumify', icon: Mic, group: 'Support' },
  { to: '/app/user/motivation', label: 'Daily Motivation', icon: Sun, group: 'Support' },
  { to: '/app/user/toolkit', label: 'Grounding & Learn', icon: Wind, group: 'Support' },
  { to: '/app/user/sos', label: 'SOS Help', icon: LifeBuoy, group: 'Support' },
  { to: '/app/user/device', label: 'Lumify Companion', icon: Cpu, group: 'Support' },
  { to: '/app/user/circle', label: 'Circle of Trust', icon: Users, group: 'Grow' },
  { to: '/app/user/community', label: 'Community', icon: MessagesSquare, group: 'Grow' },
  { to: '/app/user/support', label: 'Professional Support', icon: Stethoscope, group: 'Grow' },
  { to: '/app/user/personalization', label: 'Personalization', icon: Sparkles, group: 'Account' },
  { to: '/app/user/privacy', label: 'Privacy', icon: LockKeyhole, group: 'Account' },
  { to: '/app/user/settings', label: 'Settings', icon: Settings, group: 'Account' },
]

export const guardianNav: NavItem[] = [
  { to: '/app/guardian', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/guardian/wellbeing', label: 'Wellbeing Pulse', icon: Activity },
  { to: '/app/guardian/trends', label: 'Mood Trends', icon: TrendingUp },
  { to: '/app/guardian/alerts', label: 'Safety Alerts', icon: Bell },
  { to: '/app/guardian/reach-out', label: 'Reach Out', icon: MessageCircle },
  { to: '/app/guardian/coach', label: 'Parent Coach', icon: BookOpenText },
  { to: '/app/guardian/safety', label: 'Safety & Connection', icon: ShieldCheck },
  { to: '/app/guardian/settings', label: 'Settings', icon: Settings },
]

/** Mobile bottom navigation keeps at most five destinations. */
export const userMobileNav: NavItem[] = [
  { to: '/app/user', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/app/user/lumify', label: 'Lumify', icon: Mic },
  { to: '/app/user/mood', label: 'Mood', icon: TrendingUp },
  { to: '/app/user/toolkit', label: 'Toolkit', icon: Wind },
]

export const guardianMobileNav: NavItem[] = [
  { to: '/app/guardian', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/app/guardian/trends', label: 'Trends', icon: TrendingUp },
  { to: '/app/guardian/alerts', label: 'Alerts', icon: Bell },
  { to: '/app/guardian/coach', label: 'Coach', icon: BookOpenText },
]
