import type { MoodLevel } from '../lib/mood'

export interface City {
  id: string
  name: string
  province: string
  lat: number
  lng: number
  /** Relative size of the anonymous sample, roughly following population. */
  weight: number
  /** Urban pressure nudges the illustrative distribution towards stress. */
  pressure: number
}

export const cities: City[] = [
  { id: 'banda-aceh', name: 'Banda Aceh', province: 'Aceh', lat: 5.548, lng: 95.323, weight: 0.8, pressure: 0.2 },
  { id: 'medan', name: 'Medan', province: 'Sumatera Utara', lat: 3.595, lng: 98.672, weight: 2.6, pressure: 0.55 },
  { id: 'padang', name: 'Padang', province: 'Sumatera Barat', lat: -0.947, lng: 100.417, weight: 1.1, pressure: 0.3 },
  { id: 'pekanbaru', name: 'Pekanbaru', province: 'Riau', lat: 0.507, lng: 101.448, weight: 1.2, pressure: 0.4 },
  { id: 'batam', name: 'Batam', province: 'Kepulauan Riau', lat: 1.045, lng: 104.03, weight: 1.2, pressure: 0.5 },
  { id: 'jambi', name: 'Jambi', province: 'Jambi', lat: -1.61, lng: 103.613, weight: 0.7, pressure: 0.25 },
  { id: 'palembang', name: 'Palembang', province: 'Sumatera Selatan', lat: -2.976, lng: 104.775, weight: 1.7, pressure: 0.45 },
  { id: 'bengkulu', name: 'Bengkulu', province: 'Bengkulu', lat: -3.8, lng: 102.265, weight: 0.5, pressure: 0.2 },
  { id: 'bandar-lampung', name: 'Bandar Lampung', province: 'Lampung', lat: -5.397, lng: 105.266, weight: 1.2, pressure: 0.35 },
  { id: 'pangkal-pinang', name: 'Pangkal Pinang', province: 'Bangka Belitung', lat: -2.129, lng: 106.113, weight: 0.4, pressure: 0.15 },
  { id: 'jakarta', name: 'Jakarta', province: 'DKI Jakarta', lat: -6.208, lng: 106.846, weight: 6, pressure: 0.9 },
  { id: 'bogor', name: 'Bogor', province: 'Jawa Barat', lat: -6.595, lng: 106.816, weight: 1.6, pressure: 0.5 },
  { id: 'depok', name: 'Depok', province: 'Jawa Barat', lat: -6.402, lng: 106.794, weight: 1.8, pressure: 0.65 },
  { id: 'tangerang', name: 'Tangerang', province: 'Banten', lat: -6.178, lng: 106.63, weight: 2.2, pressure: 0.7 },
  { id: 'serang', name: 'Serang', province: 'Banten', lat: -6.12, lng: 106.15, weight: 0.7, pressure: 0.35 },
  { id: 'bandung', name: 'Bandung', province: 'Jawa Barat', lat: -6.917, lng: 107.619, weight: 3, pressure: 0.6 },
  { id: 'cirebon', name: 'Cirebon', province: 'Jawa Barat', lat: -6.732, lng: 108.552, weight: 0.7, pressure: 0.3 },
  { id: 'semarang', name: 'Semarang', province: 'Jawa Tengah', lat: -6.966, lng: 110.417, weight: 1.9, pressure: 0.5 },
  { id: 'solo', name: 'Surakarta', province: 'Jawa Tengah', lat: -7.575, lng: 110.824, weight: 1, pressure: 0.35 },
  { id: 'yogyakarta', name: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.797, lng: 110.37, weight: 2, pressure: 0.55 },
  { id: 'surabaya', name: 'Surabaya', province: 'Jawa Timur', lat: -7.257, lng: 112.752, weight: 3.4, pressure: 0.7 },
  { id: 'malang', name: 'Malang', province: 'Jawa Timur', lat: -7.983, lng: 112.621, weight: 1.6, pressure: 0.5 },
  { id: 'jember', name: 'Jember', province: 'Jawa Timur', lat: -8.172, lng: 113.7, weight: 0.8, pressure: 0.3 },
  { id: 'denpasar', name: 'Denpasar', province: 'Bali', lat: -8.67, lng: 115.212, weight: 1.4, pressure: 0.3 },
  { id: 'mataram', name: 'Mataram', province: 'Nusa Tenggara Barat', lat: -8.583, lng: 116.116, weight: 0.8, pressure: 0.25 },
  { id: 'kupang', name: 'Kupang', province: 'Nusa Tenggara Timur', lat: -10.177, lng: 123.607, weight: 0.7, pressure: 0.35 },
  { id: 'pontianak', name: 'Pontianak', province: 'Kalimantan Barat', lat: -0.026, lng: 109.342, weight: 0.9, pressure: 0.3 },
  { id: 'palangka-raya', name: 'Palangka Raya', province: 'Kalimantan Tengah', lat: -2.209, lng: 113.917, weight: 0.5, pressure: 0.2 },
  { id: 'banjarmasin', name: 'Banjarmasin', province: 'Kalimantan Selatan', lat: -3.317, lng: 114.59, weight: 0.9, pressure: 0.35 },
  { id: 'samarinda', name: 'Samarinda', province: 'Kalimantan Timur', lat: -0.502, lng: 117.154, weight: 0.9, pressure: 0.35 },
  { id: 'balikpapan', name: 'Balikpapan', province: 'Kalimantan Timur', lat: -1.265, lng: 116.831, weight: 0.8, pressure: 0.4 },
  { id: 'tanjung-selor', name: 'Tanjung Selor', province: 'Kalimantan Utara', lat: 2.837, lng: 117.367, weight: 0.3, pressure: 0.15 },
  { id: 'manado', name: 'Manado', province: 'Sulawesi Utara', lat: 1.475, lng: 124.842, weight: 0.8, pressure: 0.25 },
  { id: 'gorontalo', name: 'Gorontalo', province: 'Gorontalo', lat: 0.544, lng: 123.06, weight: 0.4, pressure: 0.2 },
  { id: 'palu', name: 'Palu', province: 'Sulawesi Tengah', lat: -0.9, lng: 119.87, weight: 0.5, pressure: 0.3 },
  { id: 'mamuju', name: 'Mamuju', province: 'Sulawesi Barat', lat: -2.677, lng: 118.889, weight: 0.3, pressure: 0.15 },
  { id: 'makassar', name: 'Makassar', province: 'Sulawesi Selatan', lat: -5.148, lng: 119.432, weight: 2, pressure: 0.55 },
  { id: 'kendari', name: 'Kendari', province: 'Sulawesi Tenggara', lat: -3.972, lng: 122.515, weight: 0.5, pressure: 0.25 },
  { id: 'ambon', name: 'Ambon', province: 'Maluku', lat: -3.695, lng: 128.181, weight: 0.5, pressure: 0.25 },
  { id: 'ternate', name: 'Ternate', province: 'Maluku Utara', lat: 0.79, lng: 127.384, weight: 0.3, pressure: 0.2 },
  { id: 'manokwari', name: 'Manokwari', province: 'Papua Barat', lat: -0.861, lng: 134.062, weight: 0.3, pressure: 0.25 },
  { id: 'sorong', name: 'Sorong', province: 'Papua Barat Daya', lat: -0.876, lng: 131.255, weight: 0.3, pressure: 0.3 },
  { id: 'nabire', name: 'Nabire', province: 'Papua Tengah', lat: -3.366, lng: 135.496, weight: 0.2, pressure: 0.3 },
  { id: 'jayapura', name: 'Jayapura', province: 'Papua', lat: -2.533, lng: 140.718, weight: 0.5, pressure: 0.35 },
  { id: 'wamena', name: 'Wamena', province: 'Papua Pegunungan', lat: -4.096, lng: 138.944, weight: 0.2, pressure: 0.3 },
  { id: 'merauke', name: 'Merauke', province: 'Papua Selatan', lat: -8.493, lng: 140.401, weight: 0.2, pressure: 0.2 },
]

/** Public mental-health hospitals. Locations are approximate (city level). */
export const services: { name: string; city: string; lat: number; lng: number }[] = [
  { name: 'RSJ Dr. Soeharto Heerdjan', city: 'Jakarta', lat: -6.164, lng: 106.797 },
  { name: 'RS Dr. H. Marzoeki Mahdi', city: 'Bogor', lat: -6.582, lng: 106.786 },
  { name: 'RSJ Prof. Dr. Soerojo', city: 'Magelang', lat: -7.495, lng: 110.226 },
  { name: 'RSJ Dr. Amino Gondohutomo', city: 'Semarang', lat: -7.005, lng: 110.464 },
  { name: 'RSJD Dr. Arif Zainudin', city: 'Surakarta', lat: -7.56, lng: 110.86 },
  { name: 'RSJ Grhasia', city: 'Yogyakarta', lat: -7.7, lng: 110.41 },
  { name: 'RSJ Menur', city: 'Surabaya', lat: -7.278, lng: 112.762 },
  { name: 'RSJ Dr. Radjiman Wediodiningrat', city: 'Lawang, Malang', lat: -7.83, lng: 112.7 },
  { name: 'RSJ Provinsi Bali', city: 'Bangli', lat: -8.45, lng: 115.35 },
  { name: 'RSJ Prof. Dr. M. Ildrem', city: 'Medan', lat: 3.55, lng: 98.72 },
  { name: 'RSJ Prof. H.B. Saanin', city: 'Padang', lat: -0.92, lng: 100.37 },
  { name: 'RSKD Provinsi Sulawesi Selatan', city: 'Makassar', lat: -5.16, lng: 119.42 },
  { name: 'RSJ Sambang Lihum', city: 'Kalimantan Selatan', lat: -3.4, lng: 114.67 },
  { name: 'RSJ Prof. Dr. V. L. Ratumbuysang', city: 'Manado', lat: 1.46, lng: 124.84 },
  { name: 'RSJD Atma Husada Mahakam', city: 'Samarinda', lat: -0.5, lng: 117.12 },
]

export type Range = 'today' | '7d' | '30d'

export type Distribution = Record<MoodLevel, number>

/** Small deterministic PRNG so the illustrative data is stable per day. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const rangeSize: Record<Range, number> = { today: 18, '7d': 120, '30d': 480 }

/**
 * Anonymous, aggregated mood counts per city. This prototype uses an
 * illustrative dataset (stable for each day) until enough real, consented
 * check-ins exist to publish k-anonymous aggregates.
 */
export function distributionFor(city: City, range: Range, day = new Date()): Distribution {
  const key = `${city.id}:${range}:${day.getFullYear()}-${day.getMonth()}-${range === 'today' ? day.getDate() : 0}`
  const rand = seeded(hash(key))
  const total = Math.round(city.weight * rangeSize[range] * (0.8 + rand() * 0.4))
  const p = city.pressure
  // Base shares, tilted by urban pressure and a little noise.
  const raw = {
    very_good: 0.22 - p * 0.15 + rand() * 0.06,
    good: 0.32 - p * 0.1 + rand() * 0.06,
    neutral: 0.25 + rand() * 0.05,
    low: 0.12 + p * 0.16 + rand() * 0.05,
    very_low: 0.04 + p * 0.11 + rand() * 0.03,
  }
  const sum = Object.values(raw).reduce((a, b) => a + b, 0)
  const out = {} as Distribution
  for (const [k, v] of Object.entries(raw)) out[k as MoodLevel] = Math.max(0, Math.round((v / sum) * total))
  return out
}

export function totalOf(d: Distribution) {
  return d.very_good + d.good + d.neutral + d.low + d.very_low
}

/** Average on a 1 (heavy) to 5 (great) scale. */
export function scoreOf(d: Distribution) {
  const total = totalOf(d)
  if (!total) return 3
  return (d.very_good * 5 + d.good * 4 + d.neutral * 3 + d.low * 2 + d.very_low) / total
}

/** 0-100 wellbeing index from the average score. */
export const indexOf = (d: Distribution) => Math.round(((scoreOf(d) - 1) / 4) * 100)
