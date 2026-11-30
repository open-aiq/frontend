import { AppShell } from '@/components/AppShell'
import { DeviceCard } from '@/components/DeviceCard'
import { MonitorCard } from '@/components/MonitorCard'
import { EmptyState, ErrorState } from '@/components/states'
import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'

export function Dashboard() {
  const { listDevices } = useApi()
  const { data: devices = [], state: status, error, retry } = useRequest(listDevices)

  return (
    <AppShell
      title="My monitors"
      subtitle="Your air monitors at a glance"
    >
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {status === 'loading' && (
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
          >
            <span className="sr-only">Loading your monitors…</span>
            {[0, 1, 2].map((key) => (
              <MonitorCard
                key={key}
                loading
              />
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="surface-raised">
            <ErrorState
              title="Couldn’t load your monitors"
              onRetry={retry}
              detail={error?.message}
            >
              The server didn’t answer this time. It’s usually brief, so give it another try.
            </ErrorState>
          </div>
        )}

        {status === 'ready' && devices.length === 0 && (
          <div className="surface-raised">
            <EmptyState title="No monitors yet">
              Add your first monitor from the Open AIQ mobile app. It pairs over Bluetooth and sets
              everything up for you. Your monitor shows up here as soon as you’ve added it.
            </EmptyState>
          </div>
        )}

        {status === 'ready' && devices.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {devices.map((device) => (
              <DeviceCard
                key={device.id}
                device={device}
              />
            ))}
          </div>
        )}
      </main>
    </AppShell>
  )
}
