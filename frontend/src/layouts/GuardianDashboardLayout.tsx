import { DashboardShell } from '../components/dashboard/DashboardShell'
import { guardianMobileNav, guardianNav } from '../components/dashboard/navConfig'

export function GuardianDashboardLayout() {
  return (
    <DashboardShell
      nav={guardianNav}
      mobileNav={guardianMobileNav}
      role="guardian"
      roleLabel={{ en: 'Guardian view', id: 'Tampilan pendamping' }}
      footerNote={{
        en: 'Private conversations remain private. You see wellbeing patterns and safety signals only.',
        id: 'Percakapan pribadi tetap pribadi. Kamu hanya melihat pola kesejahteraan dan sinyal keselamatan.',
      }}
    />
  )
}
