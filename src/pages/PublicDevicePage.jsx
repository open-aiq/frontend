import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'

import { PublicHeader } from '@/components/PublicHeader'
import { HistoryPanel } from '@/components/HistoryPanel'
import { MonitorReadings } from '@/components/readings'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRequest } from '@/hooks/useRequest'
import { getPublicDevice, getPublicDeviceCurrent, getPublicDeviceHistorical } from '@/lib/api'
import { errorKind } from '@/lib/errors'

export function PublicDevicePage() {
  const { id } = useParams()
  const device = useRequest(useCallback(() => getPublicDevice(id), [id]))
  const current = useRequest(useCallback(() => getPublicDeviceCurrent(id), [id]))
  const loadHistory = useCallback((timeline) => getPublicDeviceHistorical(id, timeline), [id])

  // Only a not-found answer means the sensor is gone or private. A dropped
  // connection or a server error is worth another try.
  const currentKind = current.state === 'error' ? errorKind(current.error) : null
  const missing =
    (device.state === 'error' && errorKind(device.error) === 'not-found') ||
    currentKind === 'not-found'
  const deviceState = missing ? 'missing' : device.state
  const retry = () => {
    device.retry()
    current.retry()
  }

  return (
    <div className="min-h-screen bg-background surface-glow">
      <PublicHeader />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/map"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Community map
        </Link>
        {deviceState === 'loading' && (
          <div className="mt-8 p-5 surface-raised">
            <LoadingState label="Loading this sensor" />
          </div>
        )}
        {deviceState === 'error' && (
          <div className="mt-8 surface-raised">
            <ErrorState
              title="Couldn’t load this sensor"
              onRetry={retry}
            />
          </div>
        )}
        {deviceState === 'missing' && (
          <div className="mt-8 surface-raised">
            <EmptyState title="Couldn’t find this sensor">
              Its owner may have stopped sharing it, or the link is out of date. You can find other
              sensors on the community map.
            </EmptyState>
          </div>
        )}
        {deviceState === 'ready' && (
          <>
            <header className="mt-4">
              <h1 className="text-3xl font-semibold tracking-tight">{device.data.name}</h1>
              <p className="mt-1 text-muted-foreground">
                {device.data.is_outdoor ? 'Outdoor' : 'Indoor'} community sensor
              </p>
            </header>
            <main className="mt-8 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Current</CardTitle>
                  <CardDescription>Averages over the last hour</CardDescription>
                </CardHeader>
                <CardContent>
                  {current.state === 'loading' && (
                    <MonitorReadings
                      loading
                      placement={device.data}
                    />
                  )}
                  {currentKind === 'no-readings' && (
                    <EmptyState title="No readings shared yet">
                      This sensor hasn’t shared a reading. Check back soon.
                    </EmptyState>
                  )}
                  {currentKind === 'unavailable' && (
                    <ErrorState
                      compact
                      title="Couldn’t load the readings"
                      onRetry={current.retry}
                    />
                  )}
                  {current.state === 'ready' && (
                    <>
                      <MonitorReadings
                        current={current.data}
                        placement={device.data}
                      />
                      {current.data.location && (
                        <Link
                          to={`/map?device=${id}`}
                          className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                        >
                          <MapPin className="size-4" /> See it on the map
                        </Link>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
              <HistoryPanel
                load={loadHistory}
                controls={false}
              />
            </main>
          </>
        )}
      </div>
    </div>
  )
}
