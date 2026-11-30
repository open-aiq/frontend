import { useCallback, useState } from 'react'

import { HistoryChart } from '@/components/HistoryChart'
import { EmptyState, ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useRequest } from '@/hooks/useRequest'

const TIMELINES = [
  { value: 'daily', label: '24 hours' },
  { value: 'weekly', label: '7 days' },
  { value: 'monthly', label: '30 days' },
  { value: 'yearly', label: '12 months' },
]

const METRICS = [
  { value: 'aqi', label: 'AQI' },
  { value: 'pm2_5', label: 'PM2.5' },
  { value: 'temperature', label: 'Temperature' },
]

// HistoryPanel is the history card inside a monitor: range and metric toggles
// over the chart, with its own loading, error and empty states. `load(timeline)`
// fetches the points. Without `controls` it shows the AQI over the last 24
// hours, for public pages.
export function HistoryPanel({ load, controls = true }) {
  const [timeline, setTimeline] = useState('daily')
  const [metricKey, setMetricKey] = useState('aqi')
  const request = useCallback(() => load(timeline), [load, timeline])
  const history = useRequest(request)
  const points = history.data ?? []
  const metric = METRICS.find((item) => item.value === metricKey)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{controls ? 'History' : 'Last 24 hours'}</CardTitle>
        {controls && <CardDescription>{metric.label} over time</CardDescription>}
      </CardHeader>
      <CardContent>
        {controls && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Toggles
              label="Time range"
              options={TIMELINES}
              value={timeline}
              onChange={setTimeline}
            />
            <Toggles
              label="Reading"
              options={METRICS}
              value={metricKey}
              onChange={setMetricKey}
            />
          </div>
        )}

        {history.state === 'loading' && (
          <div
            className="h-[280px]"
            aria-busy="true"
          >
            <span className="sr-only">Loading history…</span>
            <Skeleton className="h-full w-full rounded-2xl" />
          </div>
        )}

        {history.state === 'error' && (
          <ErrorState
            compact
            className="h-[280px]"
            title="Couldn’t load the history"
            onRetry={history.retry}
          >
            Try another range, or come back in a moment.
          </ErrorState>
        )}

        {history.state === 'ready' && points.length === 0 && (
          <EmptyState
            illustration={false}
            className="h-[280px]"
            title="Nothing recorded in this range yet"
          >
            {controls
              ? 'Try a shorter range, or check back once your monitor has been online a while.'
              : 'Check back once this sensor has been online a while.'}
          </EmptyState>
        )}

        {history.state === 'ready' && points.length > 0 && (
          <HistoryChart
            points={points}
            metricKey={metricKey}
            timeline={timeline}
          />
        )}
      </CardContent>
    </Card>
  )
}

// Toggles is a row of buttons where one is chosen, like a segmented control.
function Toggles({ label, options, value, onChange }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-1"
    >
      {options.map((option) => (
        <Button
          key={option.value}
          size="sm"
          variant={value === option.value ? 'secondary' : 'ghost'}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}
