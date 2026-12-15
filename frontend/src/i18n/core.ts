/**
 * Language state shared by React and plain modules (API client, formatters).
 * No JSX here, so Node tests can import it directly.
 */
export type Lang = 'en' | 'id'
export type Text = { en: string; id: string }
export type AppLocale = 'en-US' | 'id-ID'

export const STORAGE_KEY = 'lumify.lang'

let current: Lang = detect()

/** Called by LanguageProvider when the language changes. */
export function setCurrentLang(lang: Lang) {
  current = lang
}

function detect(): Lang {
  try {
    if (typeof window === 'undefined') return 'en'
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'id') return saved
    return window.navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en'
  } catch {
    return 'en'
  }
}

/** True when this device has an explicit language choice. */
export function hasExplicitLang() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}

/** Language for code outside React (formatters, API errors). */
export function currentLang(): Lang {
  return current
}

export function toLocale(lang: Lang): AppLocale {
  return lang === 'id' ? 'id-ID' : 'en-US'
}

export function fromLocale(locale: string | undefined | null): Lang {
  return locale === 'id-ID' ? 'id' : 'en'
}

/** Picks the string for a language. */
export function pick(text: Text | string, lang: Lang = current, id?: string): string {
  if (typeof text === 'string') return lang === 'id' && id !== undefined ? id : text
  return text[lang]
}

