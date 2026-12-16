import type { Text } from '../i18n/core.ts'
import { services } from '../content/moodmap'

/**
 * Nearby mental-health providers, found live in OpenStreetMap through the
 * public Overpass API and merged with Lumify's reviewed list of public
 * psychiatric hospitals. Only a rounded location (about 1 km) leaves the
 * browser, and Lumify does not store it.
 */

export type ProviderKind = 'psychology' | 'psychiatry' | 'puskesmas' | 'hospital' | 'clinic'
export type Need = 'urgent' | 'soon' | 'routine'

export interface Provider {
  id: string
  name: string
  kind: ProviderKind
  lat: number
  lng: number
  km: number
  address?: string
  phone?: string
  website?: string
  hours?: string
  source: 'osm' | 'lumify'
}

export interface Ranked extends Provider {
  score: number
  reasons: Text[]
}

export const kindLabel: Record<ProviderKind, Text> = {
  psychology: { en: 'Psychologist / counselling', id: 'Psikolog / konseling' },
  psychiatry: { en: 'Psychiatry / mental hospital', id: 'Psikiater / RS jiwa' },
  puskesmas: { en: 'Puskesmas', id: 'Puskesmas' },
  hospital: { en: 'Hospital (psychiatry clinic)', id: 'Rumah sakit (poli jiwa)' },
  clinic: { en: 'General clinic', id: 'Klinik umum' },
}

export const kindColor: Record<ProviderKind, string> = {
  psychology: '#6F9A6B',
  psychiatry: '#B5654F',
  puskesmas: '#D4954D',
  hospital: '#8B6A48',
  clinic: '#A19389',
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180
  const dLat = r(bLat - aLat)
  const dLng = r(bLng - aLng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

const psychiatry = /(rumah sakit jiwa|\brsj\b|\brsjd\b|\brskj\b|\brskd\b|psikiat|psychiat|kesehatan jiwa|mental hospital)/i
const psychology = /(psikolog|psycholog|konseling|counsel|biro psikologi|psikoterap|psychotherap|mental health|kesehatan mental)/i

function classify(tags: Record<string, string>): ProviderKind {
  const name = `${tags.name ?? ''} ${tags['name:en'] ?? ''}`
  const speciality = tags['healthcare:speciality'] ?? ''
  if (psychiatry.test(name) || /psychiatry/.test(speciality)) return 'psychiatry'
  if (/^(psychotherapist|psychologist|counselling)$/.test(tags.healthcare ?? '') || psychology.test(name) || /psycholog|psychotherap/.test(speciality))
    return 'psychology'
  if (/puskesmas/i.test(name)) return 'puskesmas'
  if (tags.amenity === 'hospital' || tags.healthcare === 'hospital') return 'hospital'
  return 'clinic'
}

function address(tags: Record<string, string>) {
  if (tags['addr:full']) return tags['addr:full']
  const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ')
  const parts = [street, tags['addr:suburb'] ?? tags['addr:village'], tags['addr:city'] ?? tags['addr:district']].filter(Boolean)
  return parts.length ? parts.join(', ') : undefined
}

const overpassEndpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

interface OverpassElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

const timeout = (signal: AbortSignal | undefined, ms: number) => (signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms))

/** Public Overpass servers are often busy: ask them all at once and take the first valid answer. */
async function overpass(query: string, signal?: AbortSignal): Promise<OverpassElement[]> {
  return Promise.any(
    overpassEndpoints.map(async (url) => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: timeout(signal, 15000),
      })
      if (!res.ok) throw new Error(`Overpass ${res.status}`)
      const json = (await res.json()) as { elements?: OverpassElement[]; remark?: string }
      if (!Array.isArray(json.elements) || (json.remark && /error|timed out/i.test(json.remark))) throw new Error('Overpass error')
      return json.elements
    }),
  )
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: Record<string, string | number | undefined>
}

/** Second source: Photon, a search engine over the same OpenStreetMap data. */
async function photon(lat: number, lng: number, radiusKm: number, signal?: AbortSignal): Promise<OverpassElement[]> {
  const d = radiusKm / 111
  const dl = d / Math.max(0.2, Math.cos((lat * Math.PI) / 180))
  const bbox = [lng - dl, lat - d, lng + dl, lat + d].map((v) => v.toFixed(3)).join(',')
  const terms = ['puskesmas', 'psikolog', 'psikologi', 'rumah sakit jiwa', 'psikiater', 'rumah sakit']
  const pages = await Promise.allSettled(
    terms.map(async (q) => {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat}&lon=${lng}&limit=25&bbox=${bbox}`
      const res = await fetch(url, { signal: timeout(signal, 15000) })
      if (!res.ok) throw new Error(`Photon ${res.status}`)
      return ((await res.json()) as { features?: PhotonFeature[] }).features ?? []
    }),
  )
  const ok = pages.filter((p): p is PromiseFulfilledResult<PhotonFeature[]> => p.status === 'fulfilled')
  if (!ok.length) throw new Error('Photon unavailable')
  return ok
    .flatMap((p) => p.value)
    .filter((f) => {
      const { osm_key: key, osm_value: value, name } = f.properties
      if (key === 'healthcare') return true
      if (key === 'amenity') return ['hospital', 'clinic', 'doctors'].includes(String(value))
      return key === 'office' && psychology.test(String(name ?? ''))
    })
    .map((f) => {
      const p = f.properties
      const tags: Record<string, string> = { name: String(p.name ?? '') }
      if (p.osm_key === 'amenity') tags.amenity = String(p.osm_value)
      if (p.osm_key === 'office') tags.healthcare = 'psychologist'
      if (p.osm_key === 'healthcare') tags.healthcare = String(p.osm_value)
      if (p.street) tags['addr:street'] = String(p.street)
      if (p.housenumber) tags['addr:housenumber'] = String(p.housenumber)
      if (p.district) tags['addr:suburb'] = String(p.district)
      if (p.city) tags['addr:city'] = String(p.city)
      return { type: String(p.osm_type ?? 'N'), id: Number(p.osm_id ?? 0), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], tags }
    })
}

/** Live search in OpenStreetMap (Overpass, then Photon). Throws when every source fails. */
export async function searchOsm(lat: number, lng: number, radiusKm: number, signal?: AbortSignal): Promise<Provider[]> {
  // Round to ~1 km so the exact position never leaves the device.
  const [la, lo] = [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100]
  const around = `(around:${Math.round(radiusKm * 1000)},${la},${lo})`
  const query = `[out:json][timeout:20];
(
  nwr["healthcare"~"^(psychotherapist|psychologist|counselling)$"]${around};
  nwr["healthcare:speciality"~"psychiatry|psychology|psychotherapy"]${around};
  nwr["amenity"~"^(hospital|clinic|doctors)$"]["name"~"jiwa|psikolog|psikiat|mental|konseling|psycholog|psychiat",i]${around};
  nwr["amenity"="hospital"]${around};
  nwr["name"~"^puskesmas",i]${around};
);
out center tags 250;`
  // Ask both sources at once. Overpass is richer (phone, opening hours), so if
  // Photon answers first we give Overpass a short grace period before using it.
  const rich = overpass(query, signal).then((els) => ({ rich: true, els }))
  const quick = photon(la, lo, radiusKm, signal).then((els) => ({ rich: false, els }))
  rich.catch(() => undefined)
  quick.catch(() => undefined)
  const first = await Promise.any([rich, quick])
  let elements = first.els
  if (!first.rich) {
    const better = await Promise.race([rich.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 2500))])
    if (better && better.els.length) elements = better.els
  }
  const seen = new Set<string>()
  const out: Provider[] = []
  for (const el of elements) {
    const tags = el.tags ?? {}
    const pLat = el.lat ?? el.center?.lat
    const pLng = el.lon ?? el.center?.lon
    if (!tags.name || pLat === undefined || pLng === undefined) continue
    const km = distanceKm(lat, lng, pLat, pLng)
    if (km > radiusKm * 1.05) continue
    const kind = classify(tags)
    // Photon matches loosely; keep only places that are actually care providers.
    if (kind === 'clinic' && !tags.amenity && !tags.healthcare) continue
    const key = `${tags.name.toLowerCase()}|${pLat.toFixed(3)}|${pLng.toFixed(3)}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      id: `osm-${el.type}-${el.id}`,
      name: tags.name,
      kind,
      lat: pLat,
      lng: pLng,
      km,
      address: address(tags),
      phone: tags.phone ?? tags['contact:phone'],
      website: tags.website ?? tags['contact:website'],
      hours: tags.opening_hours,
      source: 'osm',
    })
  }
  return out
}

/** Lumify's reviewed public psychiatric hospitals near a point (approximate, city level). */
export function curatedNear(lat: number, lng: number, radiusKm: number): Provider[] {
  const all = services.map((s) => ({
    id: `lumify-${s.name}`,
    name: s.name,
    kind: 'psychiatry' as const,
    lat: s.lat,
    lng: s.lng,
    km: distanceKm(lat, lng, s.lat, s.lng),
    address: s.city,
    source: 'lumify' as const,
  }))
  const near = all.filter((p) => p.km <= Math.max(radiusKm * 2, 60))
  // Always offer at least the two nearest, even outside the radius.
  return near.length >= 2 ? near : [...all].sort((a, b) => a.km - b.km).slice(0, 2)
}

/** Merge live and curated results, preferring the live entry when both exist. */
export function merge(osm: Provider[], curated: Provider[]) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
  const names = osm.map((p) => norm(p.name))
  const extra = curated.filter((c) => !names.some((n) => n.includes(norm(c.name).slice(0, 12)) || norm(c.name).includes(n.slice(0, 12))))
  return [...osm, ...extra]
}

const fit: Record<Need, Record<ProviderKind, number>> = {
  urgent: { psychiatry: 1, psychology: 0.85, puskesmas: 0.8, hospital: 0.75, clinic: 0.3 },
  soon: { psychology: 1, psychiatry: 0.85, puskesmas: 0.85, hospital: 0.6, clinic: 0.3 },
  routine: { psychology: 1, puskesmas: 0.9, psychiatry: 0.6, hospital: 0.5, clinic: 0.35 },
}

/**
 * A transparent score: how well the type of care fits the person's need,
 * minus distance, plus small bonuses for details that make the first call
 * easier. Every bonus becomes a written reason.
 */
export function rank(list: Provider[], need: Need): Ranked[] {
  return list
    .map((p) => {
      const reasons: Text[] = []
      let score = fit[need][p.kind] * 100 - Math.min(p.km, 80) * 1.6
      if (fit[need][p.kind] >= 0.85) reasons.push({ en: `Fits your need: ${kindLabel[p.kind].en.toLowerCase()}`, id: `Sesuai kebutuhanmu: ${kindLabel[p.kind].id.toLowerCase()}` })
      if (p.km <= 3) reasons.push({ en: `Very close (${p.km.toFixed(1)} km)`, id: `Sangat dekat (${p.km.toFixed(1)} km)` })
      else if (p.km <= 10) reasons.push({ en: `Close (${p.km.toFixed(1)} km)`, id: `Dekat (${p.km.toFixed(1)} km)` })
      if (p.kind === 'puskesmas') {
        score += 4
        reasons.push({ en: 'BPJS entry point, low or no cost', id: 'Pintu masuk BPJS, biaya rendah/gratis' })
      }
      if (p.phone) {
        score += 8
        reasons.push({ en: 'Phone number listed', id: 'Nomor telepon tersedia' })
      }
      if (p.hours) {
        score += 4
        reasons.push({ en: 'Opening hours listed', id: 'Jam buka tersedia' })
      }
      if (p.website) score += 2
      if (p.source === 'lumify') {
        score += 6
        reasons.push({ en: 'Public mental hospital reviewed by Lumify', id: 'RS jiwa publik yang ditinjau Lumify' })
      }
      return { ...p, score, reasons }
    })
    .sort((a, b) => b.score - a.score)
}

/** Live results have exact coordinates; curated ones are approximate, so search by name. */
export const directionsUrl = (p: Provider) =>
  p.source === 'osm'
    ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name} ${p.address ?? ''}`.trim())}`
