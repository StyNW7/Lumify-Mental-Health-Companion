import { format, parseISO } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { currentLang } from '../i18n/core.ts'

export function formatDate(iso: string, pattern = 'd MMM yyyy') {
  try {
    return format(parseISO(iso), pattern, currentLang() === 'id' ? { locale: idLocale } : undefined)
  } catch {
    return iso
  }
}

export function greeting(date = new Date()) {
  const h = date.getHours()
  const id = currentLang() === 'id'
  if (h < 11) return id ? 'Selamat pagi' : 'Good morning'
  if (h < 15) return id ? 'Selamat siang' : 'Good afternoon'
  if (h < 18) return id ? 'Selamat sore' : 'Good afternoon'
  return id ? 'Selamat malam' : 'Good evening'
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

const E164 = /^\+[1-9][0-9]{6,14}$/

export function normalizePhone(input: string) {
  const compact = input.replace(/[\s()./-]/g, '')
  if (compact.startsWith('+')) return compact
  if (compact.startsWith('0')) return `+62${compact.slice(1)}`
  if (compact.startsWith('62')) return `+${compact}`
  return compact
}

export function isValidPhone(value: string) {
  return E164.test(value)
}

export const PHONE_HINT =
  'Use the international format with a country code, for example +6281297894752.'

export function phoneHint() {
  return currentLang() === 'id'
    ? 'Gunakan format internasional dengan kode negara, misalnya +6281297894752.'
    : PHONE_HINT
}
