import { useEffect } from 'react'
import { Circle, CircleMarker, MapContainer, Marker, Pane, TileLayer, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { City, Distribution } from '../../content/moodmap'
import { services } from '../../content/moodmap'
import { moodByValue, moodGradient } from '../../lib/mood'
import type { MoodLevel } from '../../lib/mood'
import { useLang } from '../../i18n'

export interface CityStat {
  city: City
  dist: Distribution
  total: number
  score: number
  index: number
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
    const fit = () => map.fitBounds([[-11, 95], [6, 141]], { padding: [8, 8] })
    fit()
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
  const { t } = useLang()
  const max = Math.max(1, ...stats.map((s) => s.total))
  // Colour cities relative to each other, so differences between them stand out.
  const lo = Math.min(...stats.map((s) => s.index))
  const hi = Math.max(...stats.map((s) => s.index))
  const tone = (s: CityStat) => moodGradient(hi === lo ? 0.5 : (s.index - lo) / (hi - lo))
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
      {/* Blurred heat layer */}
      <Pane name="heat" style={{ zIndex: 390 }}>
        {stats.map((s) => {
          const share = filter === 'all' ? 1 : s.dist[filter] / Math.max(1, s.total)
          const weight = filter === 'all' ? s.total / max : share * 2.2
          if (weight <= 0.01) return null
          return (
            <Circle
              key={`heat-${s.city.id}-${filter}`}
              center={[s.city.lat, s.city.lng]}
              radius={70000 + Math.sqrt(weight) * 230000}
              pathOptions={{
                stroke: false,
                fillColor: filter === 'all' ? tone(s) : moodByValue[filter].color,
                fillOpacity: filter === 'all' ? 0.62 : Math.min(0.9, 0.2 + share * 2),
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
          return (
            <CircleMarker
              key={`pt-${s.city.id}`}
              center={[s.city.lat, s.city.lng]}
              radius={(active ? 9 : 5) + Math.sqrt(s.total / max) * 6}
              pathOptions={{
                color: active ? '#523A28' : '#ffffff',
                weight: active ? 3 : 2,
                fillColor: filter === 'all' ? tone(s) : moodByValue[filter].color,
                fillOpacity: 0.95,
              }}
              eventHandlers={{ click: () => onSelect(s.city.id) }}
            >
              <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                <span style={{ display: 'block', fontWeight: 600 }}>{s.city.name}</span>
                <span style={{ display: 'block', fontSize: 11, opacity: 0.75 }}>{s.city.province}</span>
                <span style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
                  {t('Wellbeing index', 'Indeks kesejahteraan')}: <b>{s.index}</b> · {s.total.toLocaleString()} {t('check-ins', 'check-in')}
                </span>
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
