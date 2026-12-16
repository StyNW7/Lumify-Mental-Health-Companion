import type { Text } from '../i18n/core.ts'
import type { MoodLevel } from '../lib/mood'

/**
 * MoodMap Indonesia — prototype dataset.
 *
 * Every number on the map comes from three hand-written inputs per city, so
 * each one can be explained:
 *
 *  1. `daily`  – average anonymous check-ins per day (roughly city size ×
 *                Lumify adoption).
 *  2. `base`   – the 30-day mood mix in percent: very good, good, okay, low,
 *                heavy. It sums to 100 and reflects a written `driver`.
 *  3. `week`   – what changed this week and why. A negative shift moves
 *                check-ins from the light moods towards the heavy ones (for
 *                example final exams); a positive shift does the opposite
 *                (for example a holiday with family).
 *
 * The "7 days" view applies the weekly shift, "Today" applies it more strongly
 * because the cause is happening right now. Counts are percentages × volume,
 * rounded with the largest-remainder method so they always add up exactly.
 *
 * Privacy: a city is only shown when a range has at least `K_ANON` check-ins,
 * and a single mood count below `MIN_CELL` is reported as "< 5".
 */

export const K_ANON = 20
export const MIN_CELL = 5

export type Range = 'today' | '7d' | '30d'
export type Distribution = Record<MoodLevel, number>
type Mix = [number, number, number, number, number]

export interface City {
  id: string
  name: string
  province: string
  island: string
  lat: number
  lng: number
  daily: number
  base: Mix
  driver: Text
  week: { shift: number; reason: Text }
}

const order: MoodLevel[] = ['very_good', 'good', 'neutral', 'low', 'very_low']

export const cities: City[] = [
  // Sumatra
  { id: 'banda-aceh', name: 'Banda Aceh', province: 'Aceh', island: 'Sumatra', lat: 5.548, lng: 95.323, daily: 15, base: [18, 34, 29, 13, 6],
    driver: { en: 'Close-knit community and strong mosque networks soften stress.', id: 'Komunitas yang erat dan jaringan masjid yang kuat meredam stres.' },
    week: { shift: 0, reason: { en: 'A steady week.', id: 'Minggu yang stabil.' } } },
  { id: 'medan', name: 'Medan', province: 'Sumatera Utara', island: 'Sumatra', lat: 3.595, lng: 98.672, daily: 70, base: [11, 27, 31, 21, 10],
    driver: { en: 'Big-city traffic and job competition for young adults.', id: 'Macet kota besar dan persaingan kerja bagi anak muda.' },
    week: { shift: -1, reason: { en: 'Heavy rain slowed commutes.', id: 'Hujan deras memperlambat perjalanan.' } } },
  { id: 'padang', name: 'Padang', province: 'Sumatera Barat', island: 'Sumatra', lat: -0.947, lng: 100.417, daily: 25, base: [16, 32, 30, 15, 7],
    driver: { en: 'Strong family ties, but many young people leave to work (merantau).', id: 'Ikatan keluarga kuat, tapi banyak anak muda pergi merantau.' },
    week: { shift: -1, reason: { en: 'Final exams (UAS) at local campuses.', id: 'UAS di kampus-kampus setempat.' } } },
  { id: 'pekanbaru', name: 'Pekanbaru', province: 'Riau', island: 'Sumatra', lat: 0.507, lng: 101.448, daily: 25, base: [13, 30, 31, 18, 8],
    driver: { en: 'Fast-growing city with long working hours.', id: 'Kota yang tumbuh cepat dengan jam kerja panjang.' },
    week: { shift: 0, reason: { en: 'A steady week.', id: 'Minggu yang stabil.' } } },
  { id: 'batam', name: 'Batam', province: 'Kepulauan Riau', island: 'Sumatra', lat: 1.045, lng: 104.03, daily: 25, base: [11, 26, 31, 21, 11],
    driver: { en: 'Factory shift work and many workers living far from family.', id: 'Kerja shift pabrik dan banyak pekerja jauh dari keluarga.' },
    week: { shift: -3, reason: { en: 'Year-end production targets and overtime.', id: 'Target produksi akhir tahun dan lembur.' } } },
  { id: 'palembang', name: 'Palembang', province: 'Sumatera Selatan', island: 'Sumatra', lat: -2.976, lng: 104.775, daily: 35, base: [14, 30, 31, 17, 8],
    driver: { en: 'Mid-sized city pace with family support nearby.', id: 'Ritme kota menengah dengan dukungan keluarga di dekat.' },
    week: { shift: 0, reason: { en: 'A steady week.', id: 'Minggu yang stabil.' } } },
  { id: 'bandar-lampung', name: 'Bandar Lampung', province: 'Lampung', island: 'Sumatra', lat: -5.397, lng: 105.266, daily: 25, base: [15, 31, 31, 16, 7],
    driver: { en: 'Many commute to Java for work and study.', id: 'Banyak yang pulang-pergi ke Jawa untuk kerja dan kuliah.' },
    week: { shift: 1, reason: { en: 'People heading home early for the holidays.', id: 'Banyak yang mulai pulang kampung untuk liburan.' } } },
  // Java
  { id: 'jakarta', name: 'Jakarta', province: 'DKI Jakarta', island: 'Java', lat: -6.208, lng: 106.846, daily: 140, base: [9, 24, 30, 24, 13],
    driver: { en: 'Long commutes, work pressure and a high cost of living.', id: 'Perjalanan panjang, tekanan kerja, dan biaya hidup tinggi.' },
    week: { shift: -4, reason: { en: 'Year-end deadlines and rain-season traffic.', id: 'Tenggat akhir tahun dan macet musim hujan.' } } },
  { id: 'tangerang', name: 'Tangerang', province: 'Banten', island: 'Java', lat: -6.178, lng: 106.63, daily: 60, base: [10, 26, 31, 22, 11],
    driver: { en: 'Commuter belt and factory work around the capital.', id: 'Kawasan penyangga ibu kota dengan banyak pekerja pabrik dan komuter.' },
    week: { shift: -2, reason: { en: 'Year-end overtime.', id: 'Lembur akhir tahun.' } } },
  { id: 'depok', name: 'Depok', province: 'Jawa Barat', island: 'Java', lat: -6.402, lng: 106.794, daily: 45, base: [10, 25, 30, 23, 12],
    driver: { en: 'Large campuses plus long commutes into Jakarta.', id: 'Kampus besar ditambah perjalanan panjang ke Jakarta.' },
    week: { shift: -5, reason: { en: 'Final exams (UAS) at large universities.', id: 'UAS di universitas-universitas besar.' } } },
  { id: 'bogor', name: 'Bogor', province: 'Jawa Barat', island: 'Java', lat: -6.595, lng: 106.816, daily: 40, base: [13, 30, 31, 18, 8],
    driver: { en: 'Greener and cooler, but many commute to Jakarta.', id: 'Lebih hijau dan sejuk, tapi banyak yang komuter ke Jakarta.' },
    week: { shift: -3, reason: { en: 'Heavy rain disrupting the commuter line.', id: 'Hujan deras mengganggu perjalanan KRL.' } } },
  { id: 'bandung', name: 'Bandung', province: 'Jawa Barat', island: 'Java', lat: -6.917, lng: 107.619, daily: 75, base: [14, 30, 29, 19, 8],
    driver: { en: 'Student and creative city with a lively social life.', id: 'Kota pelajar dan kreatif dengan kehidupan sosial yang hidup.' },
    week: { shift: -4, reason: { en: 'Final exams (UAS) season.', id: 'Musim UAS.' } } },
  { id: 'semarang', name: 'Semarang', province: 'Jawa Tengah', island: 'Java', lat: -6.966, lng: 110.417, daily: 45, base: [14, 31, 30, 17, 8],
    driver: { en: 'Port and trade city with a moderate pace.', id: 'Kota pelabuhan dan dagang dengan ritme sedang.' },
    week: { shift: -3, reason: { en: 'Heavy rain and tidal flooding (rob) in low areas.', id: 'Hujan deras dan banjir rob di daerah rendah.' } } },
  { id: 'yogyakarta', name: 'Yogyakarta', province: 'DI Yogyakarta', island: 'Java', lat: -7.797, lng: 110.37, daily: 55, base: [12, 27, 30, 21, 10],
    driver: { en: 'Many students far from home (anak rantau) and thesis pressure.', id: 'Banyak mahasiswa rantau dan tekanan skripsi.' },
    week: { shift: -6, reason: { en: 'Final exams plus thesis deadlines before the holidays.', id: 'UAS ditambah tenggat skripsi sebelum libur.' } } },
  { id: 'surakarta', name: 'Surakarta', province: 'Jawa Tengah', island: 'Java', lat: -7.575, lng: 110.824, daily: 25, base: [17, 33, 30, 14, 6],
    driver: { en: 'Calmer pace and family usually close by.', id: 'Ritme lebih tenang dan keluarga biasanya dekat.' },
    week: { shift: -1, reason: { en: 'Exams at local campuses.', id: 'Ujian di kampus setempat.' } } },
  { id: 'surabaya', name: 'Surabaya', province: 'Jawa Timur', island: 'Java', lat: -7.257, lng: 112.752, daily: 90, base: [11, 27, 31, 21, 10],
    driver: { en: 'Industrial and port hub, hot climate, busy work culture.', id: 'Pusat industri dan pelabuhan, panas, budaya kerja sibuk.' },
    week: { shift: -2, reason: { en: 'Year-end sales and work targets.', id: 'Target kerja dan penjualan akhir tahun.' } } },
  { id: 'malang', name: 'Malang', province: 'Jawa Timur', island: 'Java', lat: -7.983, lng: 112.621, daily: 40, base: [15, 31, 29, 17, 8],
    driver: { en: 'Cool student city; most stress comes from studies.', id: 'Kota pelajar yang sejuk; stres terbesar dari kuliah.' },
    week: { shift: -5, reason: { en: 'Final exams (UAS) season.', id: 'Musim UAS.' } } },
  // Bali & Nusa Tenggara
  { id: 'denpasar', name: 'Denpasar', province: 'Bali', island: 'Bali & Nusa Tenggara', lat: -8.67, lng: 115.212, daily: 35, base: [19, 34, 27, 14, 6],
    driver: { en: 'Outdoor life and strong banjar community; income depends on tourism.', id: 'Hidup di luar ruang dan komunitas banjar yang kuat; penghasilan bergantung pariwisata.' },
    week: { shift: 2, reason: { en: 'Holiday season brings steady work.', id: 'Musim liburan membawa pekerjaan yang stabil.' } } },
  { id: 'mataram', name: 'Mataram', province: 'Nusa Tenggara Barat', island: 'Bali & Nusa Tenggara', lat: -8.583, lng: 116.116, daily: 15, base: [18, 33, 30, 13, 6],
    driver: { en: 'Smaller city with close family networks.', id: 'Kota kecil dengan jaringan keluarga yang dekat.' },
    week: { shift: 1, reason: { en: 'A quiet week.', id: 'Minggu yang tenang.' } } },
  { id: 'kupang', name: 'Kupang', province: 'Nusa Tenggara Timur', island: 'Bali & Nusa Tenggara', lat: -10.177, lng: 123.607, daily: 12, base: [13, 28, 31, 19, 9],
    driver: { en: 'Economic pressure and long dry seasons.', id: 'Tekanan ekonomi dan musim kemarau panjang.' },
    week: { shift: 4, reason: { en: 'Christmas preparations and family gatherings.', id: 'Persiapan Natal dan kumpul keluarga.' } } },
  // Kalimantan
  { id: 'pontianak', name: 'Pontianak', province: 'Kalimantan Barat', island: 'Kalimantan', lat: -0.026, lng: 109.342, daily: 20, base: [16, 32, 30, 15, 7],
    driver: { en: 'River city with a relaxed pace.', id: 'Kota sungai dengan ritme santai.' },
    week: { shift: 1, reason: { en: 'Holiday plans lifting spirits.', id: 'Rencana liburan menaikkan semangat.' } } },
  { id: 'banjarmasin', name: 'Banjarmasin', province: 'Kalimantan Selatan', island: 'Kalimantan', lat: -3.317, lng: 114.59, daily: 20, base: [15, 33, 31, 15, 6],
    driver: { en: 'Close communities and a slower daily rhythm.', id: 'Komunitas yang dekat dan ritme harian lebih lambat.' },
    week: { shift: 0, reason: { en: 'A steady week.', id: 'Minggu yang stabil.' } } },
  { id: 'balikpapan', name: 'Balikpapan', province: 'Kalimantan Timur', island: 'Kalimantan', lat: -1.265, lng: 116.831, daily: 25, base: [14, 30, 30, 18, 8],
    driver: { en: 'Oil and gas rotations and the new capital (IKN) build-up.', id: 'Rotasi kerja migas dan pembangunan ibu kota baru (IKN).' },
    week: { shift: -1, reason: { en: 'Project deadlines before year end.', id: 'Tenggat proyek sebelum akhir tahun.' } } },
  { id: 'samarinda', name: 'Samarinda', province: 'Kalimantan Timur', island: 'Kalimantan', lat: -0.502, lng: 117.154, daily: 20, base: [14, 31, 31, 17, 7],
    driver: { en: 'Provincial capital with mining-linked jobs.', id: 'Ibu kota provinsi dengan pekerjaan terkait tambang.' },
    week: { shift: 0, reason: { en: 'A steady week.', id: 'Minggu yang stabil.' } } },
  // Sulawesi
  { id: 'makassar', name: 'Makassar', province: 'Sulawesi Selatan', island: 'Sulawesi', lat: -5.148, lng: 119.432, daily: 50, base: [13, 29, 30, 19, 9],
    driver: { en: 'Eastern Indonesia’s main hub: busy, young and competitive.', id: 'Pusat Indonesia timur: sibuk, muda, dan kompetitif.' },
    week: { shift: -3, reason: { en: 'Final exams (UAS) at large universities.', id: 'UAS di universitas-universitas besar.' } } },
  { id: 'palu', name: 'Palu', province: 'Sulawesi Tengah', island: 'Sulawesi', lat: -0.9, lng: 119.87, daily: 12, base: [11, 26, 31, 21, 11],
    driver: { en: 'Still recovering from the 2018 earthquake and tsunami.', id: 'Masih pulih dari gempa dan tsunami 2018.' },
    week: { shift: 0, reason: { en: 'A steady week.', id: 'Minggu yang stabil.' } } },
  { id: 'manado', name: 'Manado', province: 'Sulawesi Utara', island: 'Sulawesi', lat: 1.475, lng: 124.842, daily: 20, base: [20, 34, 28, 12, 6],
    driver: { en: 'Warm social life and active church communities.', id: 'Kehidupan sosial hangat dan komunitas gereja yang aktif.' },
    week: { shift: 5, reason: { en: 'Christmas season: family reunions and celebrations.', id: 'Musim Natal: kumpul keluarga dan perayaan.' } } },
  // Maluku & Papua
  { id: 'ambon', name: 'Ambon', province: 'Maluku', island: 'Maluku & Papua', lat: -3.695, lng: 128.181, daily: 10, base: [17, 32, 30, 14, 7],
    driver: { en: 'Music-loving, community-centred city.', id: 'Kota musik yang berpusat pada komunitas.' },
    week: { shift: 4, reason: { en: 'Christmas season celebrations.', id: 'Perayaan musim Natal.' } } },
  { id: 'jayapura', name: 'Jayapura', province: 'Papua', island: 'Maluku & Papua', lat: -2.533, lng: 140.718, daily: 12, base: [12, 28, 31, 19, 10],
    driver: { en: 'Many live far from family; mental health services are scarce.', id: 'Banyak yang jauh dari keluarga; layanan kesehatan jiwa masih terbatas.' },
    week: { shift: 3, reason: { en: 'Christmas and family visits.', id: 'Natal dan kunjungan keluarga.' } } },
]

/** Public mental-health hospitals. Locations are approximate (city level). */
export const services: { name: string; city: string; lat: number; lng: number }[] = [
  { name: 'RSJ Dr. Soeharto Heerdjan', city: 'Jakarta', lat: -6.164, lng: 106.797 },
  { name: 'RS Dr. H. Marzoeki Mahdi', city: 'Bogor', lat: -6.582, lng: 106.786 },
  { name: 'RSJ Provinsi Jawa Barat', city: 'Cisarua, Bandung Barat', lat: -6.79, lng: 107.57 },
  { name: 'RSJ Prof. Dr. Soerojo', city: 'Magelang', lat: -7.495, lng: 110.226 },
  { name: 'RSJD Dr. Amino Gondohutomo', city: 'Semarang', lat: -7.005, lng: 110.464 },
  { name: 'RSJD Dr. Arif Zainudin', city: 'Surakarta', lat: -7.56, lng: 110.86 },
  { name: 'RSJ Grhasia', city: 'Sleman, Yogyakarta', lat: -7.7, lng: 110.41 },
  { name: 'RSJ Menur', city: 'Surabaya', lat: -7.278, lng: 112.762 },
  { name: 'RSJ Dr. Radjiman Wediodiningrat', city: 'Lawang, Malang', lat: -7.83, lng: 112.7 },
  { name: 'RSJ Provinsi Bali', city: 'Bangli', lat: -8.45, lng: 115.35 },
  { name: 'RSJ Mutiara Sukma', city: 'Mataram', lat: -8.6, lng: 116.13 },
  { name: 'RSJ Naimata', city: 'Kupang', lat: -10.15, lng: 123.64 },
  { name: 'RSJ Aceh', city: 'Banda Aceh', lat: 5.55, lng: 95.34 },
  { name: 'RSJ Prof. Dr. M. Ildrem', city: 'Medan', lat: 3.55, lng: 98.72 },
  { name: 'RSJ Prof. H.B. Saanin', city: 'Padang', lat: -0.92, lng: 100.37 },
  { name: 'RSJ Tampan', city: 'Pekanbaru', lat: 0.47, lng: 101.38 },
  { name: 'RSJ Ernaldi Bahar', city: 'Palembang', lat: -2.95, lng: 104.73 },
  { name: 'RSJ Daerah Provinsi Lampung', city: 'Bandar Lampung', lat: -5.35, lng: 105.24 },
  { name: 'RSJ Provinsi Kalimantan Barat', city: 'Singkawang', lat: 0.9, lng: 108.98 },
  { name: 'RSJ Sambang Lihum', city: 'Banjar, Kalimantan Selatan', lat: -3.4, lng: 114.67 },
  { name: 'RSJD Atma Husada Mahakam', city: 'Samarinda', lat: -0.5, lng: 117.12 },
  { name: 'RSKD Dadi Provinsi Sulawesi Selatan', city: 'Makassar', lat: -5.16, lng: 119.42 },
  { name: 'RSJ Prof. Dr. V. L. Ratumbuysang', city: 'Manado', lat: 1.46, lng: 124.84 },
  { name: 'RSJ Abepura', city: 'Jayapura', lat: -2.6, lng: 140.63 },
]

/* ---------- Derivation ---------- */

const days: Record<Range, number> = { today: 1, '7d': 7, '30d': 30 }
/** How strongly this week's cause shows in each range. */
const shiftWeight: Record<Range, number> = { today: 1.5, '7d': 1, '30d': 0 }
/** Where a +1 shift moves percentage points (light moods gain, heavy ones lose). */
const shiftSpread: Mix = [0.6, 0.8, 0, -0.8, -0.6]

/** The mood mix in percent for a range, before rounding to counts. */
export function mixFor(city: City, range: Range): Mix {
  const s = city.week.shift * shiftWeight[range]
  const raw = city.base.map((p, i) => Math.max(1, p + s * shiftSpread[i])) as Mix
  const sum = raw.reduce((a, b) => a + b, 0)
  return raw.map((v) => (v / sum) * 100) as Mix
}

/** Anonymous check-ins in a range: daily volume × days. Today counts a full day. */
export function volumeFor(city: City, range: Range) {
  return Math.round(city.daily * days[range])
}

/** Largest-remainder rounding keeps the five counts summing to the total. */
function apportion(total: number, mix: Mix): Distribution {
  const exact = mix.map((p) => (p / 100) * total)
  const floor = exact.map(Math.floor)
  let left = total - floor.reduce((a, b) => a + b, 0)
  const byRemainder = exact.map((v, i) => [v - floor[i], i] as const).sort((a, b) => b[0] - a[0])
  for (const [, i] of byRemainder) {
    if (left <= 0) break
    floor[i] += 1
    left -= 1
  }
  return Object.fromEntries(order.map((m, i) => [m, floor[i]])) as Distribution
}

export function distributionFor(city: City, range: Range): Distribution {
  return apportion(volumeFor(city, range), mixFor(city, range))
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

export const emptyDistribution = (): Distribution => ({ very_good: 0, good: 0, neutral: 0, low: 0, very_low: 0 })

/** Moods that mean someone is struggling, used for the "needs support" share. */
export const heavyMoods: MoodLevel[] = ['low', 'very_low']
