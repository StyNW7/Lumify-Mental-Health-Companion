import { useAuth, homeRouteFor } from '../context/AuthContext'
import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PublicLayout } from '../layouts/PublicLayout'
import { UserDashboardLayout } from '../layouts/UserDashboardLayout'
import { GuardianDashboardLayout } from '../layouts/GuardianDashboardLayout'
import { ProtectedRoute, RoleRoute } from './guards'
import Home from '../pages/public/Home'
import { useLang } from '../i18n'

// The landing page ships in the initial bundle; everything else is split so the
// first visit does not pay for the dashboard and charting libraries.
const NotFound = lazy(() => import('../pages/public/NotFound'))
const About = lazy(() => import('../pages/public/About'))

const Login = lazy(() => import('../pages/auth/Login'))
const SignUp = lazy(() => import('../pages/auth/SignUp'))
const Onboarding = lazy(() => import('../pages/auth/Onboarding'))

const UserOverview = lazy(() => import('../pages/user/Overview'))
const Journal = lazy(() => import('../pages/user/JournalCheckIns'))
const More = lazy(() => import('../pages/shared/More').then((m) => ({ default: m.MorePage })))
const Personalization = lazy(() =>
  import('../pages/connected/Wellbeing').then((m) => ({
    default: m.PersonalizationPage,
  })),
)
const Toolkit = lazy(() => import('../pages/user/Toolkit'))
const TalkToLumify = lazy(() =>
  import('../pages/connected/Conversation').then((m) => ({
    default: m.ConversationPage,
  })),
)
const CircleOfTrust = lazy(() =>
  import('../pages/connected/Connections').then((m) => ({
    default: m.CirclePage,
  })),
)
const ProfessionalSupport = lazy(() => import('../pages/user/Support'))
const SafetyAlerts = lazy(() =>
  import('../pages/connected/Connections').then((m) => ({
    default: m.AlertsPage,
  })),
)
const MyLumify = lazy(() =>
  import('../pages/connected/Devices').then((m) => ({
    default: m.DevicesPage,
  })),
)
const Privacy = lazy(() =>
  import('../pages/connected/Account').then((m) => ({
    default: m.PrivacyPage,
  })),
)
const UserSettings = lazy(() =>
  import('../pages/connected/Account').then((m) => ({
    default: m.SettingsPage,
  })),
)
const Motivation = lazy(() => import('../pages/user/Motivation'))
const Focus = lazy(() => import('../pages/user/Focus'))
const Sos = lazy(() => import('../pages/user/Sos'))
const Community = lazy(() => import('../pages/user/Community'))
const MoodMapPage = lazy(() => import('../pages/user/MoodMapPage'))
const Learn = lazy(() => import('../pages/user/Learn'))
const GuardianOverview = lazy(() =>
  import('../pages/connected/Guardian').then((m) => ({
    default: m.GuardianPage,
  })),
)

const legacySections = [
  'how-it-works',
  'features',
  'safety',
  'support',
  'framework',
  'ecosystem',
  'accessibility',
  'impact',
]

function RouteFallback() {
  const { t } = useLang()
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <span
        className="h-7 w-7 animate-spin rounded-full border-2 border-apricot border-t-transparent"
        aria-hidden="true"
      />
      <span className="sr-only">{t('Loading', 'Memuat')}</span>
    </div>
  )
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          {/* The former public pages are now sections of the home page. */}
          <Route path="/about" element={<About />} />
          {legacySections.map((section) => (
            <Route
              key={section}
              path={`/${section}`}
              element={<Navigate to={`/#${section}`} replace />}
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/app" element={<AccountHome />} />
        <Route
          path="/guardian"
          element={<Navigate to="/app/guardian" replace />}
        />
        <Route path="/auth/complete" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/onboarding" element={<Onboarding />} />

        <Route
          path="/app/user"
          element={
            <ProtectedRoute>
              <RoleRoute role="user">
                <UserDashboardLayout />
              </RoleRoute>
            </ProtectedRoute>
          }
        >
          <Route index element={<UserOverview />} />
          <Route path="more" element={<More role="user" />} />
          <Route path="lumify" element={<TalkToLumify />} />
          <Route path="mood" element={<Navigate to="/app/user/journal" replace />} />
          <Route path="motivation" element={<Motivation />} />
          <Route path="check" element={<Navigate to="/app/user/journal?check=who5" replace />} />
          <Route path="focus" element={<Focus />} />
          <Route path="sos" element={<Sos />} />
          <Route path="community" element={<Community />} />
          <Route path="moodmap" element={<MoodMapPage />} />
          <Route path="learn" element={<Learn />} />
          <Route path="journal" element={<Journal />} />
          <Route path="toolkit" element={<Toolkit />} />
          <Route path="toolkit/:activityId" element={<Toolkit />} />
          <Route path="circle" element={<CircleOfTrust />} />
          <Route path="support" element={<ProfessionalSupport />} />
          <Route path="device" element={<MyLumify />} />
          <Route path="personalization" element={<Personalization />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="settings" element={<UserSettings />} />
        </Route>

        <Route
          path="/app/guardian"
          element={
            <ProtectedRoute>
              <RoleRoute role="guardian">
                <GuardianDashboardLayout />
              </RoleRoute>
            </ProtectedRoute>
          }
        >
          <Route index element={<GuardianOverview />} />
          <Route path="more" element={<More role="guardian" />} />
          <Route path="wellbeing" element={<GuardianOverview />} />
          <Route path="trends" element={<GuardianOverview />} />
          <Route path="alerts" element={<SafetyAlerts />} />
          <Route path="reach-out" element={<SafetyAlerts />} />
          <Route path="coach" element={<Toolkit coach />} />
          <Route path="coach/:activityId" element={<Toolkit coach />} />
          <Route path="safety" element={<GuardianOverview />} />
          <Route path="settings" element={<UserSettings />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

function AccountHome() {
  const { user, isReady, profile } = useAuth()
  if (!isReady) return <RouteFallback />
  return (
    <Navigate
      to={
        !user
          ? '/login'
          : profile?.eligibility !== 'allowed'
            ? '/onboarding'
            : homeRouteFor(user.role)
      }
      replace
    />
  )
}
