import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { api, ApiError, resetSession } from '../api/client'
import type { Profile, ProfileUpdate } from '../api/schema'
import type { Role, User } from '../types'
import { clearStorage } from '../lib/storage'
import { initials } from '../lib/format'
import { fromLocale, hasExplicitLang, toLocale, useLang } from '../i18n'

export interface SignUpInput {
  name: string
  email: string
  password: string
}

interface AuthContextValue {
  profile: Profile | null
  user: User | null
  isAuthenticated: boolean
  isReady: boolean
  error: string
  refresh: () => Promise<void>
  signIn: (email: string, password: string) => Promise<Profile>
  signUp: (input: SignUpInput) => Promise<Profile>
  requestPasswordReset: (email: string) => Promise<void>
  resetPassword: (token: string, password: string) => Promise<void>
  changePassword: (current: string, next: string) => Promise<void>
  reauthenticate: (password: string) => Promise<void>
  saveProfile: (value: ProfileUpdate) => Promise<void>
  updateUser: (patch: Partial<User>) => Promise<void>
  signOut: () => Promise<void>
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function timezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta'
  } catch {
    return 'Asia/Jakarta'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const { lang, setLang, t } = useLang()

  const refresh = useCallback(async () => {
    const current = ++generation.current
    try {
      // Serverless APIs can be cold. Retry gateway errors and network
      // failures a few times before showing a connection problem.
      const waits = [2500, 5000, 9000, 15000]
      let next: Profile | undefined
      for (let attempt = 0; ; attempt++) {
        try {
          next = await api<Profile>('/v1/me')
          break
        } catch (err) {
          const waking = !(err instanceof ApiError) || [502, 503, 504].includes(err.status)
          if (!waking || attempt >= waits.length || current !== generation.current) throw err
          await new Promise((resolve) => setTimeout(resolve, waits[attempt]))
        }
      }
      if (current === generation.current) {
        setProfile(next)
        setError('')
      }
    } catch (err) {
      if (current !== generation.current) return
      setProfile(null)
      if (!(err instanceof ApiError && err.status === 401))
        setError(err instanceof Error ? err.message : 'Cannot connect to Lumify.')
    } finally {
      if (current === generation.current) setIsReady(true)
    }
  }, [])

  useEffect(() => {
    for (const key of ['lumify.auth.user', 'lumify.appdata.v2', 'lumify.signup.draft']) clearStorage(key)
    void refresh()
    const clear = () => {
      generation.current++
      setProfile(null)
      setIsReady(true)
    }
    window.addEventListener('lumify:unauthenticated', clear)
    return () => window.removeEventListener('lumify:unauthenticated', clear)
  }, [refresh])

  /** A successful sign-in replaces any in-flight profile load. */
  const adopt = useCallback((next: Profile) => {
    generation.current++
    resetSession()
    setProfile(next)
    setError('')
    setIsReady(true)
  }, [])

  const signIn = async (email: string, password: string) => {
    const next = await api<Profile>('/v1/auth/login', {
      method: 'POST',
      public: true,
      body: { email: email.trim(), password },
    })
    adopt(next)
    return next
  }

  const signUp = async ({ name, email, password }: SignUpInput) => {
    const next = await api<Profile>('/v1/auth/signup', {
      method: 'POST',
      public: true,
      body: { display_name: name.trim(), email: email.trim(), password, locale: toLocale(lang), timezone: timezone() },
    })
    adopt(next)
    return next
  }

  const requestPasswordReset = async (email: string) => {
    await api('/v1/auth/password/forgot', { method: 'POST', public: true, body: { email: email.trim() } })
  }

  const resetPassword = async (token: string, password: string) => {
    await api('/v1/auth/password/reset', { method: 'POST', public: true, body: { token, password } })
    resetSession()
    generation.current++
    setProfile(null)
  }

  const changePassword = async (current: string, next: string) => {
    await api('/v1/auth/password/change', {
      method: 'POST',
      body: { current_password: current, new_password: next },
    })
  }

  const reauthenticate = async (password: string) => {
    await api('/v1/auth/reauthenticate', { method: 'POST', body: { password } })
  }

  const saveProfile = useCallback(async (body: ProfileUpdate) => {
    setProfile(await api<Profile>('/v1/me', { method: 'PATCH', body }))
  }, [])

  const updateUser = async (patch: Partial<User>) => {
    if (!profile) throw new Error(t('Please sign in.', 'Silakan masuk terlebih dahulu.'))
    await saveProfile({
      display_name: patch.preferredName ?? patch.name ?? profile.display_name,
      locale: profile.locale,
      timezone: profile.timezone,
      roles: profile.roles,
      age_band: profile.age_band,
      shared_phone: profile.shared_phone,
      version: profile.version,
    })
  }

  const signOut = async () => {
    try {
      await api('/v1/auth/logout', { method: 'POST' })
    } finally {
      resetSession()
      generation.current++
      setProfile(null)
    }
  }

  // Keep the account language in step with the language switch, so Lumify's
  // replies, exercises and support resources follow it. On a device with no
  // explicit choice yet, the account's saved language wins instead.
  const synced = useRef<string | null>(null)
  useEffect(() => {
    if (!profile) {
      synced.current = null
      return
    }
    if (synced.current !== profile.id) {
      synced.current = profile.id
      if (!hasExplicitLang() && profile.locale !== toLocale(lang)) {
        setLang(fromLocale(profile.locale))
        return
      }
    }
    if (profile.locale === toLocale(lang) || profile.deleting) return
    const desired = toLocale(lang)
    void saveProfile({
      display_name: profile.display_name,
      locale: desired,
      timezone: profile.timezone,
      roles: profile.roles,
      age_band: profile.age_band,
      shared_phone: profile.shared_phone,
      version: profile.version,
    }).catch(() => {
      /* The interface language still changes; the account follows next time. */
    })
  }, [profile, lang, setLang, saveProfile])

  const user: User | null = profile
    ? {
        id: profile.id,
        name: profile.display_name,
        preferredName: profile.display_name,
        email: profile.email ?? '',
        role: profile.roles.includes('user') ? 'user' : 'guardian',
        avatarInitials: initials(profile.display_name),
        joinedAt: '',
      }
    : null
  return (
    <AuthContext.Provider
      value={{
        profile,
        user,
        isAuthenticated: !!profile,
        isReady,
        error,
        refresh,
        signIn,
        signUp,
        requestPasswordReset,
        resetPassword,
        changePassword,
        reauthenticate,
        saveProfile,
        updateUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
// eslint-disable-next-line react-refresh/only-export-components
export function homeRouteFor(role: Role) {
  return role === 'guardian' ? '/app/guardian' : '/app/user'
}
