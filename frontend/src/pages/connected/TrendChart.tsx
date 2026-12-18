import { Area, AreaChart, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { Trends } from '../../api/schema'
import { LumifyTooltip, chartColors } from '../../components/charts/chartTheme'
import { isMoodLevel, moodByValue, moodScale, scoreColor } from '../../lib/mood'
import { useTheme } from '../../context/ThemeContext'
import { useLang } from '../../i18n'
import { moods, words } from './state'

interface LevelRow {
  date: string
  level: number | null
  count: number
}

/** Average mood level per day, 1 (heavy) to 5 (great). Days without check-ins stay empty. */
function levelRows(value: Trends): LevelRow[] {
  return value.buckets.map((b) => {
    let sum = 0
    let count = 0
    if (b.state === 'available')
      for (const c of b.counts)
        if (isMoodLevel(c.label) && c.count > 0) {
          sum += moodByValue[c.label].score * c.count
          count += c.count
        }
    return { date: b.start_date, level: count ? Math.round((sum / count) * 10) / 10 : null, count }
  })
}

function LevelDot(props: { cx?: number; cy?: number; payload?: LevelRow; active?: boolean; surface: string }) {
  const { cx, cy, payload, active, surface } = props
  if (cx == null || cy == null || payload?.level == null) return null
  return <circle cx={cx} cy={cy} r={active ? 6 : 4.5} fill={scoreColor(payload.level)} stroke={surface} strokeWidth={2} />
}

/** For one person's own journal: how each day felt, as a line they can follow. */
function MoodLevelChart({ value }: { value: Trends }) {
  const { isDark } = useTheme()
  const { t, locale } = useLang()
  const shortDate = (v: string) => new Date(`${v}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const rows = levelRows(value)
  const grid = isDark ? '#2E2620' : chartColors.grid
  const axis = isDark ? '#8F8173' : chartColors.axis
  const surface = isDark ? '#1D1814' : '#FFFFFF'
  const line = isDark ? '#DDA261' : chartColors.apricot
  const levelName = (level: number) => t(moodScale.find((m) => m.score === Math.round(level))?.short ?? { en: '', id: '' })
  const filled = rows.filter((r) => r.level != null)
  if (filled.length === 0)
    return (
      <p className="py-12 text-center text-sm text-ink-secondary">
        {t('Your pattern will appear when enough check-ins are available.', 'Polamu akan muncul setelah cukup banyak check-in.')}
      </p>
    )
  const recent = filled.slice(-7)
  const earlier = filled.slice(-14, -7)
  const avg = (list: LevelRow[]) => list.reduce((n, r) => n + (r.level ?? 0), 0) / list.length
  const delta = earlier.length >= 3 ? avg(recent) - avg(earlier) : 0
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-secondary">
        {t('Last 7 days, on average:', '7 hari terakhir, rata-rata:')}{' '}
        <span className="inline-flex items-center gap-1.5 font-semibold text-brown-dark">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: scoreColor(avg(recent)) }} aria-hidden="true" />
          {levelName(avg(recent))}
        </span>
        {Math.abs(delta) >= 0.3 ? (
          <span className="text-ink-muted">
            {' · '}
            {delta > 0 ? t('lighter than the week before', 'lebih ringan dari minggu sebelumnya') : t('heavier than the week before', 'lebih berat dari minggu sebelumnya')}
          </span>
        ) : null}
      </p>
      <div className="h-60 w-full min-w-0" role="img" aria-label={t('Average mood level per day', 'Rata-rata tingkat mood per hari')}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="moodLevelFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={line} stopOpacity={isDark ? 0.28 : 0.24} />
                <stop offset="100%" stopColor={line} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={grid} vertical={false} />
            <XAxis dataKey="date" tick={{ fill: axis, fontSize: 11, fontWeight: 500 }} tickLine={false} axisLine={false} tickFormatter={(v) => shortDate(String(v))} minTickGap={16} />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tickFormatter={(v: number) => levelName(v)}
              tick={{ fill: axis, fontSize: 11, fontWeight: 500 }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip
              cursor={{ stroke: line, strokeWidth: 1, strokeDasharray: '3 4' }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as LevelRow | undefined
                if (!active || !row || row.level == null) return null
                return (
                  <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
                    <p className="border-b border-line-soft bg-cream/70 px-3.5 py-2 text-[11px] font-semibold text-brown">{shortDate(row.date)}</p>
                    <p className="flex items-center gap-2 px-3.5 py-2.5 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: scoreColor(row.level) }} aria-hidden="true" />
                      <span className="font-semibold text-brown-dark">{levelName(row.level)}</span>
                      <span className="text-ink-muted">· {row.count} check-in</span>
                    </p>
                  </div>
                )
              }}
            />
            <Area
              type="monotone"
              dataKey="level"
              stroke={line}
              strokeWidth={2}
              fill="url(#moodLevelFill)"
              connectNulls
              dot={(p: object) => <LevelDot key={String((p as { index?: number }).index)} {...(p as object)} surface={surface} />}
              activeDot={(p: object) => <LevelDot {...(p as object)} active surface={surface} />}
              isAnimationActive
              animationDuration={900}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm text-ink-secondary">
        <summary className="cursor-pointer font-medium text-brown">{t('View data table', 'Lihat tabel data')}</summary>
        <div className="mt-3 max-h-64 overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="p-2">{t('Date', 'Tanggal')}</th>
                <th className="p-2">{t('Average mood', 'Rata-rata mood')}</th>
                <th className="p-2">{t('Check-ins', 'Check-in')}</th>
              </tr>
            </thead>
            <tbody>
              {filled.map((r) => (
                <tr key={r.date}>
                  <th className="whitespace-nowrap p-2 font-normal">{shortDate(r.date)}</th>
                  <td className="p-2">
                    {levelName(r.level ?? 0)} ({r.level?.toLocaleString(locale)})
                  </td>
                  <td className="p-2 tabular">{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}

export function TrendChart({ value, variant = 'counts' }: { value: Trends; variant?: 'counts' | 'level' }) {
  if (variant === 'level') return <MoodLevelChart value={value} />
  return <MoodCountChart value={value} />
}

function MoodCountChart({ value }: { value: Trends }) {
  const { isDark } = useTheme()
  const { t, locale } = useLang()
  const shortDate = (v: string) => new Date(`${v}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const grid = isDark ? '#2E2620' : chartColors.grid
  const axis = isDark ? '#8F8173' : chartColors.axis
  // Same mood colours as the check-in, journal and MoodMap.
  const colors = [
    moodByValue.very_low.color,
    moodByValue.low.color,
    moodByValue.neutral.color,
    moodByValue.good.color,
    moodByValue.very_good.color,
    isDark ? '#5A4C40' : '#D9CFC4',
  ]
  const axisProps = { tick: { fill: axis, fontSize: 11, fontWeight: 500 }, tickLine: false, axisLine: false }
  const rows = value.buckets.map((b) => ({
    date: b.start_date,
    ...Object.fromEntries(
      moods.map((m) => [m, b.state === 'available' ? (b.counts.find((c) => c.label === m)?.count ?? 0) : null]),
    ),
  }))
  if (!value.buckets.some((b) => b.state === 'available' && b.counts.some((c) => c.count > 0)))
    return (
      <p className="py-12 text-center text-sm text-ink-secondary">
        {t('Your pattern will appear when enough check-ins are available.', 'Polamu akan muncul setelah cukup banyak check-in.')}
      </p>
    )
  return (
    <div className="space-y-4">
      <div className="h-64 w-full min-w-0" aria-label={t('Mood check-in counts by date', 'Jumlah check-in mood per tanggal')}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} maxBarSize={22}>
            <CartesianGrid stroke={grid} vertical={false} />
            <XAxis dataKey="date" {...axisProps} tickFormatter={(v) => shortDate(String(v))} minTickGap={12} />
            <YAxis {...axisProps} allowDecimals={false} width={28} domain={[0, (max: number) => Math.max(2, max)]} />
            <Tooltip cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(82,58,40,0.05)' }} content={<LumifyTooltip labelFormatter={shortDate} />} />
            {moods.map((m, i) => (
              <Bar key={m} dataKey={m} name={words(m)} stackId="mood" fill={colors[i]} radius={i === moods.length - 1 ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-ink-secondary">
        {moods.map((m, i) => (
          <span className="inline-flex items-center gap-1.5" key={m}>
            <span className="h-2 w-2 rounded-full" style={{ background: colors[i] }} />
            {words(m)}
          </span>
        ))}
      </div>
      <details className="text-sm text-ink-secondary">
        <summary className="cursor-pointer font-medium text-brown">{t('View data table', 'Lihat tabel data')}</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="p-2">{t('Period', 'Periode')}</th>
                {moods.map((m) => (
                  <th className="p-2" key={m}>
                    {words(m)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {value.buckets.map((b) => (
                <tr key={b.start_date}>
                  <th className="whitespace-nowrap p-2 font-normal">{shortDate(b.start_date)}</th>
                  {moods.map((m) => (
                    <td className="p-2" key={m}>
                      {b.state === 'available'
                        ? (b.counts.find((c) => c.label === m)?.count ?? 0)
                        : t('Not enough data', 'Data belum cukup')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
