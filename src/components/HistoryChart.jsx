import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { formatNumber } from '@/lib/format'
import { buildSeries } from '@/lib/history'

// Rows shown in the hover tooltip for every bucket, regardless of the plotted metric.
const TOOLTIP_ROWS = [
  { key: 'aqi', label: 'AQI', digits: 0 },
  { key: 'pm1_0', label: 'PM1', unit: 'µg/m³' },
  { key: 'pm2_5', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'pm10_0', label: 'PM10', unit: 'µg/m³' },
  { key: 'temperature', label: 'Temperature', unit: '°C' },
  { key: 'humidity', label: 'Humidity', unit: '%', digits: 0 },
  { key: 'heat_index', label: 'Feels like', unit: '°C' },
]

// formatMetric shows a value with its unit, or "--" when it's unknown.
function formatMetric({ unit, digits = 1 }, value) {
  const text = formatNumber(value, digits)
  return unit && text !== '--' ? `${text} ${unit}` : text
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { metrics, tooltipLabel } = payload[0].payload

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-soft">
      <p className="mb-1 font-medium text-popover-foreground">{tooltipLabel}</p>
      {!metrics && <p className="text-muted-foreground">No data</p>}
      {metrics && (
        <dl className="space-y-0.5">
          {TOOLTIP_ROWS.map((row) => (
            <div
              key={row.key}
              className="flex justify-between gap-4"
            >
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-medium tabular-nums text-popover-foreground">
                {formatMetric(row, metrics[row.key])}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

// HistoryChart plots ONE metric over time (single hue, no legend — the active
// metric toggle names the series); the tooltip carries the full reading.
// points: [{ timestamp, label, metrics }]; metricKey: e.g. "aqi";
// timeline: the API range ("daily", "weekly", "monthly", "yearly"). Every
// bucket of the range is plotted; buckets without readings are gaps, and times
// are shown in the viewer's local time zone.
export function HistoryChart({ points, metricKey, timeline }) {
  const data = useMemo(
    () => buildSeries(points, timeline, metricKey),
    [points, timeline, metricKey],
  )

  return (
    <figure>
      <figcaption className="sr-only">{chartSummary(data, metricKey, timeline)}</figcaption>
      <div aria-hidden="true">
        <HistoryArea data={data} />
      </div>
    </figure>
  )
}

const RANGES = {
  daily: 'the last 24 hours',
  weekly: 'the last 7 days',
  monthly: 'the last 30 days',
  yearly: 'the last 12 months',
}

// chartSummary is the chart in words for screen readers: the range, then the
// lowest, highest and latest values, e.g. "AQI over the last 24 hours: lowest
// 21, highest 48, latest 32."
export function chartSummary(data, metricKey, timeline) {
  const row = TOOLTIP_ROWS.find((item) => item.key === metricKey) ?? { label: metricKey }
  const heading = `${row.label} over ${RANGES[timeline] ?? 'this range'}`
  const values = data.map((item) => item.value).filter((value) => value != null)
  if (!values.length) return `${heading}: no readings.`
  const low = formatMetric(row, Math.min(...values))
  const high = formatMetric(row, Math.max(...values))
  const latest = formatMetric(row, values.at(-1))
  return `${heading}: lowest ${low}, highest ${high}, latest ${latest}.`
}

function HistoryArea({ data }) {
  return (
    <ResponsiveContainer
      width="100%"
      height={280}
    >
      <AreaChart
        data={data}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
      >
        <defs>
          <linearGradient
            id="history-fill"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="var(--chart-1)"
              stopOpacity={0.25}
            />
            <stop
              offset="100%"
              stopColor="var(--chart-1)"
              stopOpacity={0.02}
            />
          </linearGradient>
        </defs>
        <CartesianGrid
          vertical={false}
          stroke="var(--border)"
        />
        <XAxis
          dataKey="axisLabel"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          minTickGap={24}
        />
        <YAxis
          width={40}
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ stroke: 'var(--border)' }}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke="var(--chart-1)"
          strokeWidth={2}
          fill="url(#history-fill)"
          connectNulls={false}
          dot={renderIsolatedDot}
          activeDot={{ r: 4 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// An area cannot draw a lone value between two gaps, so show it as a dot.
function renderIsolatedDot({ cx, cy, index, payload }) {
  if (!payload?.isolated || cx == null || cy == null) {
    return <g key={index} />
  }
  return (
    <circle
      key={index}
      cx={cx}
      cy={cy}
      r={3}
      fill="var(--chart-1)"
    />
  )
}
