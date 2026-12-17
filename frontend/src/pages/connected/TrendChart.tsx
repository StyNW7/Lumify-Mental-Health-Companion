import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { Trends } from '../../api/schema'
import { LumifyTooltip, chartColors } from '../../components/charts/chartTheme'
import { moodByValue } from '../../lib/mood'
import { useTheme } from '../../context/ThemeContext'
import { useLang } from '../../i18n'
import { moods, words } from './state'

export function TrendChart({ value }: { value: Trends }) {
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
