import type { Text } from '../i18n/core.ts'

/**
 * Shared demo accounts, seeded and refreshed daily by the backend
 * (internal/demo). They exist so judges and visitors can try Lumify at once.
 */
export interface DemoAccount {
  key: 'user' | 'guardian'
  name: string
  email: string
  role: Text
  story: Text
  home: string
}

export const DEMO_PASSWORD = 'LumifyDemo2027'

export const demoAccounts: DemoAccount[] = [
  {
    key: 'user',
    name: 'Nadia',
    email: 'nadia@lumify.id',
    role: { en: 'User · university student', id: 'Pengguna · mahasiswi' },
    story: {
      en: 'A month of check-ins, WHO-5 and digital balance scores, focus sessions and journals after a heavy exam season.',
      id: 'Sebulan check-in, skor WHO-5 dan keseimbangan digital, sesi fokus, dan jurnal setelah masa UTS yang berat.',
    },
    home: '/app/user',
  },
  {
    key: 'guardian',
    name: 'Ratna',
    email: 'ratna@lumify.id',
    role: { en: 'Guardian · Nadia’s mother', id: 'Pendamping · ibu Nadia' },
    story: {
      en: 'Sees only what Nadia chose to share: wellbeing pulse, mood trend, safety alerts and her safety plan.',
      id: 'Hanya melihat yang Nadia izinkan: denyut kesejahteraan, tren mood, peringatan keamanan, dan rencana keselamatannya.',
    },
    home: '/app/guardian',
  },
]
