import { useEffect } from 'react'
import { Circle, CircleMarker, MapContainer, Marker, Pane, TileLayer, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { City, Distribution } from '../../content/moodmap'
import { K_ANON, MIN_CELL, services } from '../../content/moodmap'
import { moodByValue, moodGradient } from '../../lib/mood'
import type { MoodLevel } from '../../lib/mood'
import { useLang } from '../../i18n'

export interface CityStat {
  city: City
  dist: Distribution
  total: number
  index: number
  /** Below the k-anonymity threshold for this range: never shown in detail. */
  hidden: boolean
  /** Share (0-1) and count of the filtered mood, or of all check-ins. */
  share: number
  count: number
}

const serviceIcon = L.divIcon({
  className: '',
  html: '<span style="display:flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:6px;background:#fff;border:1.5px solid #B5654F;color:#B5654F;font-weight:700;font-size:13px;line-height:1;box-shadow:0 2px 6px rgba(82,58,40,.25)">+</span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

const youIcon = L.divIcon({
  className: '',
  html: '<span style="position:relative;display:block;width:18px;height:18px"><span style="position:absolute;inset:-8px;border-radius:999px;background:rgba(212,149,77,.35);animation:ring-out 2.4s cubic-bezier(.22,1,.36,1) infinite"></span><span style="position:absolute;inset:0;border-radius:999px;background:#523A28;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3)"></span></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

function FlyTo({ target }: { target: City | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 6.5), { duration: 0.8 })
  }, [target, map])
  return null
}

function Fit() {
  const map = useMap()
  useEffect(() => {
    map.fitBounds([[-11, 95], [6, 141]], { padding: [8, 8] })
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

export function MoodMap({
  stats,
  filter,
  selected,
  onSelect,
  showServices,
  mine,
}: {
  stats: CityStat[]
  filter: MoodLevel | 'all'
  selected: City | null
  onSelect: (id: string) => void
  showServices: boolean
  mine: { city: City; mood: MoodLevel } | null
}) {
  const { t, locale } = useLang()
  const visible = stats.filter((s) => !s.hidden)
  const maxCount = Math.max(1, ...visible.map((s) => s.count))
  const shares = visible.map((s) => s.share)
  const [loShare, hiShare] = [Math.min(...shares), Math.max(...shares)]
  // "All moods": colour by wellbeing index, relative to the other cities.
  const lo = Math.min(...visible.map((s) => s.index))
  const hi = Math.max(...visible.map((s) => s.index))
  const tone = (s: CityStat) => moodGradient(hi === lo ? 0.5 : (s.index - lo) / (hi - lo))
  // One mood: how much more common it is here than in the city where it is rarest.
  const strength = (s: CityStat) => (hiShare === loShare ? 0.5 : (s.share - loShare) / (hiShare - loShare))
  const fill = (s: CityStat) => (filter === 'all' ? tone(s) : moodByValue[filter].color)
  const pct = (v: number) => `${Math.round(v * 100)}%`

  return (
    <MapContainer
      className="lumify-map h-full w-full"
      center={[-2.5, 118]}
      zoom={5}
      minZoom={4}
      maxZoom={11}
      maxBounds={[
        [-20, 85],
        [15, 150],
      ]}
      scrollWheelZoom={false}
      attributionControl
      zoomSnap={0.25}
    >
      <Fit />
      <FlyTo target={selected} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {/* Soft heat: size follows how many check-ins (of the chosen mood) a city has. */}
      <Pane name="heat" style={{ zIndex: 390 }}>
        {visible.map((s) => {
          const weight = s.count / maxCount
          if (weight <= 0.005) return null
          return (
            <Circle
              key={`heat-${s.city.id}-${filter}`}
              center={[s.city.lat, s.city.lng]}
              radius={45000 + Math.sqrt(weight) * 210000}
              pathOptions={{
                stroke: false,
                fillColor: fill(s),
                fillOpacity: filter === 'all' ? 0.55 : 0.18 + strength(s) * 0.62,
              }}
              interactive={false}
            />
          )
        })}
      </Pane>
      {/* Crisp, clickable city points */}
      <Pane name="points" style={{ zIndex: 450 }}>
        {stats.map((s) => {
          const active = selected?.id === s.city.id
          if (s.hidden)
            return (
              <CircleMarker
                key={`pt-${s.city.id}`}
                center={[s.city.lat, s.city.lng]}
                radius={active ? 7 : 4}
                pathOptions={{ color: '#ffffff', weight: 1.5, fillColor: '#A19389', fillOpacity: 0.7, dashArray: '2 2' }}
                eventHandlers={{ click: () => onSelect(s.city.id) }}
              >
                <Tooltip direction="top" offset={[0, -6]} opacity={1}>
                  <span style={{ display: 'block', fontWeight: 600 }}>{s.city.name}</span>
                  <span style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
                    {t(`Fewer than ${K_ANON} check-ins: hidden for privacy`, `Kurang dari ${K_ANON} check-in: disembunyikan demi privasi`)}
                  </span>
                </Tooltip>
              </CircleMarker>
            )
          const size = filter === 'all' ? Math.sqrt(s.count / maxCount) : 0.25 + strength(s) * 0.75
          return (
            <CircleMarker
              key={`pt-${s.city.id}-${filter}`}
              center={[s.city.lat, s.city.lng]}
              radius={(active ? 9 : 5) + size * 7}
              pathOptions={{
                color: active ? '#523A28' : '#ffffff',
                weight: active ? 3 : 2,
                fillColor: fill(s),
                fillOpacity: 0.95,
              }}
              eventHandlers={{ click: () => onSelect(s.city.id) }}
            >
              <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                <span style={{ display: 'block', fontWeight: 600 }}>{s.city.name}</span>
                <span style={{ display: 'block', fontSize: 11, opacity: 0.75 }}>{s.city.province}</span>
                {filter === 'all' ? (
                  <span style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
                    {t('Wellbeing index', 'Indeks kesejahteraan')}: <b>{s.index}</b> · {s.total.toLocaleString(locale)} {t('check-ins', 'check-in')}
                  </span>
                ) : (
                  <span style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
                    {t(moodByValue[filter].label)}: <b>{pct(s.share)}</b> ·{' '}
                    {s.count < MIN_CELL ? `< ${MIN_CELL}` : s.count.toLocaleString(locale)} {t(`of ${s.total.toLocaleString(locale)}`, `dari ${s.total.toLocaleString(locale)}`)}
                  </span>
                )}
              </Tooltip>
            </CircleMarker>
          )
        })}
      </Pane>
      {showServices
        ? services.map((h) => (
            <Marker key={h.name} position={[h.lat, h.lng]} icon={serviceIcon} zIndexOffset={500}>
              <Tooltip direction="top" offset={[0, -10]}>
                <span style={{ display: 'block', fontWeight: 600 }}>{h.name}</span>
                <span style={{ display: 'block', fontSize: 11, opacity: 0.75 }}>
                  {h.city} · {t('approximate location', 'lokasi perkiraan')}
                </span>
              </Tooltip>
            </Marker>
          ))
        : null}
      {mine ? (
        <Marker position={[mine.city.lat + 0.12, mine.city.lng + 0.12]} icon={youIcon} zIndexOffset={1000}>
          <Tooltip direction="top" offset={[0, -10]} permanent>
            {t('You', 'Kamu')} · {t(moodByValue[mine.mood].label)}
          </Tooltip>
        </Marker>
      ) : null}
    </MapContainer>
  )
}
