import { DashboardShell } from '../components/dashboard/DashboardShell'
import { userMobileNav, userNav } from '../components/dashboard/navConfig'
import { SosButton } from '../components/dashboard/Wellbeing'
import { FocusTimerProvider } from '../context/FocusTimerContext'
import { FocusImmersive, FocusMini } from '../components/focus/FocusOverlays'

export function UserDashboardLayout() {
  return (
    <FocusTimerProvider>
      <DashboardShell
        nav={userNav}
        mobileNav={userMobileNav}
        role="user"
        roleLabel={{ en: 'Your space', id: 'Ruangmu' }}
        footerNote={{
          en: 'Your conversations stay private. You choose what is saved and who can reach you.',
          id: 'Percakapanmu tetap privat. Kamu yang memilih apa yang disimpan dan siapa yang bisa menghubungimu.',
        }}
      />
      <SosButton />
      <FocusMini />
      <FocusImmersive />
    </FocusTimerProvider>
  )
}
