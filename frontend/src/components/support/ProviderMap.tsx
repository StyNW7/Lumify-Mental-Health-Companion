import { useEffect } from 'react'
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import type { Ranked } from '../../lib/providers'
import { kindColor, kindLabel } from '../../lib/providers'
import { useLang } from '../../i18n'

function Frame({ center, radiusKm, points }: { center: [number, number]; radiusKm: number; points: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    const d = radiusKm / 111
    const lats = [center[0] - d, center[0] + d, ...points.map((p) => p[0])]
    const lngs = [center[1] - d, center[1] + d, ...points.map((p) => p[1])]
    map.fitBounds(
      [
        [Math.min(...lats), Math.min(...lngs)],
        [Math.max(...lats), Math.max(...lngs)],
      ],
      { padding: [16, 16], maxZoom: 14 },
    )
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
    // Re-frame when the search changes, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, center[0], center[1], radiusKm, points.length])
  return null
}

function Focus({ target }: { target: Ranked | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 13), { duration: 0.6 })
  }, [target, map])
  return null
}

export function ProviderMap({
  center,
  radiusKm,
  results,
  selected,
  onSelect,
}: {
  center: [number, number]
  radiusKm: number
  results: Ranked[]
  selected: Ranked | null
  onSelect: (id: string) => void
}) {
  const { t } = useLang()
  // Curated entries outside the search area stay in the list but off the frame.
  const inFrame = results.filter((r) => r.km <= radiusKm * 1.5)
  return (
    <MapContainer className="lumify-map h-full w-full" center={center} zoom={12} scrollWheelZoom={false} attributionControl>
      <Frame center={center} radiusKm={radiusKm} points={inFrame.map((r) => [r.lat, r.lng])} />
      <Focus target={selected} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Circle center={center} radius={radiusKm * 1000} pathOptions={{ color: '#D4954D', weight: 1.5, dashArray: '4 6', fillColor: '#D4954D', fillOpacity: 0.05 }} interactive={false} />
      {results.map((r, i) => {
        const active = selected?.id === r.id
        return (
          <CircleMarker
            key={r.id}
            center={[r.lat, r.lng]}
            radius={active ? 10 : i < 3 ? 8 : 6}
            pathOptions={{ color: active ? '#523A28' : '#ffffff', weight: active ? 3 : 2, fillColor: kindColor[r.kind], fillOpacity: 0.95 }}
            eventHandlers={{ click: () => onSelect(r.id) }}
          >
            <Tooltip direction="top" offset={[0, -8]} opacity={1}>
              <span style={{ display: 'block', fontWeight: 600 }}>
                {i < 3 ? `#${i + 1} · ` : ''}
                {r.name}
              </span>
              <span style={{ display: 'block', fontSize: 11, opacity: 0.75 }}>
                {t(kindLabel[r.kind])} · {r.km.toFixed(1)} km
              </span>
            </Tooltip>
          </CircleMarker>
        )
      })}
      <CircleMarker center={center} radius={7} pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#523A28', fillOpacity: 1 }}>
        <Tooltip direction="top" offset={[0, -8]} permanent>
          {t('You (approx.)', 'Kamu (perkiraan)')}
        </Tooltip>
      </CircleMarker>
    </MapContainer>
  )
}
