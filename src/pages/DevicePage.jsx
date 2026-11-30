import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Settings } from 'lucide-react'

import { AppShell } from '@/components/AppShell'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { HistoryPanel } from '@/components/HistoryPanel'
import { MonitorReadings } from '@/components/readings'
import { DeviceMissingState, EmptyState, ErrorState } from '@/components/states'
import { useOwnedDevice } from '@/hooks/useOwnedDevice'
import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'
import { errorKind } from '@/lib/errors'
import { formatNumber } from '@/lib/format'
import { hasRecentReadings } from '@/lib/readings'

export function DevicePage() {
  const { getDeviceCurrent, getDeviceHistorical } = useApi()
  const { id } = useParams()
  const owned = useOwnedDevice(id)
  const current = useRequest(useCallback(() => getDeviceCurrent(id), [getDeviceCurrent, id]))
  const loadHistory = useCallback(
    (timeline) => getDeviceHistorical(id, timeline),
    [getDeviceHistorical, id],
  )

  const currentKind = current.state === 'error' ? errorKind(current.error) : null
  const missing = owned.state === 'missing' || currentKind === 'not-found'

  if (missing || owned.state === 'error') {
    return (
      <AppShell
        backTo="/app"
        backLabel="Back to my monitors"
        title={missing ? 'Couldn’t find this monitor' : 'Couldn’t load this monitor'}
      >
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="surface-raised">
            {missing ? (
              <DeviceMissingState />
            ) : (
              <ErrorState
                title="Couldn’t load this monitor"
                onRetry={() => {
                  owned.retry()
                  current.retry()
                }}
              />
            )}
          </div>
        </main>
      </AppShell>
    )
  }

  const device = owned.device
  const reading = current.data

  return (
    <AppShell
      backTo="/app"
      backLabel="Back to my monitors"
      title={
        owned.state === 'ready' ? (
          device.name
        ) : (
          <span className="text-muted-foreground">Loading monitor…</span>
        )
      }
    >
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex justify-end">
          <Link
            to={`/app/devices/${id}/settings`}
            className={buttonVariants({ variant: 'outline' })}
          >
            <Settings className="size-4" /> Monitor settings
          </Link>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Current</CardTitle>
            <CardDescription>Averages over the last hour</CardDescription>
          </CardHeader>
          <CardContent>
            {current.state === 'loading' && <MonitorReadings loading />}

            {currentKind === 'no-readings' && (
              <EmptyState title="Waiting for the first reading">
                Once your monitor is online and sending data, its readings show up here. The first
                one can take up to about 5 minutes.
              </EmptyState>
            )}

            {currentKind === 'unavailable' && (
              <ErrorState
                compact
                title="Couldn’t load the latest readings"
                onRetry={current.retry}
              />
            )}

            {current.state === 'ready' && (
              <div className="space-y-6">
                <MonitorReadings
                  current={reading}
                  device={device}
                />
                {hasRecentReadings(reading) && (
                  <p className="text-xs text-muted-foreground">
                    Based on {reading.sample_count} sample{reading.sample_count === 1 ? '' : 's'} in
                    the last hour
                    {reading.location &&
                      ` · location ${formatNumber(reading.location.lat, 4)}, ${formatNumber(reading.location.lon, 4)} (${reading.location.provider})`}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <HistoryPanel load={loadHistory} />
      </main>
    </AppShell>
  )
}
