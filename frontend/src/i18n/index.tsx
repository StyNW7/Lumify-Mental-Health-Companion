import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

/**
 * Lumify speaks English and Bahasa Indonesia. Copy lives next to the
 * component that shows it, as an English/Indonesian pair:
 *
 *   const { t } = useLang()
 *   t('Good morning', 'Selamat pagi')
 *   t({ en: 'Mood', id: 'Suasana hati' })
 */
import { STORAGE_KEY, currentLang, pick, setCurrentLang, toLocale } from './core'
import type { AppLocale, Lang, Text } from './core'

export * from './core'

interface LanguageContextValue {
  lang: Lang
  locale: AppLocale
  setLang: (lang: Lang) => void
  toggleLang: () => void
  t: (text: Text | string, id?: string) => string
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(currentLang)

  useEffect(() => {
    setCurrentLang(lang)
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setCurrentLang(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* storage unavailable: the choice lasts for this visit */
    }
    setLangState(next)
    window.dispatchEvent(new CustomEvent('lumify:language', { detail: next }))
  }, [])

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      locale: toLocale(lang),
      setLang,
      toggleLang: () => setLang(lang === 'en' ? 'id' : 'en'),
      t: (text, id) => pick(text, lang, id),
    }),
    [lang, setLang],
  )
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLang() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLang must be used within a LanguageProvider')
  return context
}
