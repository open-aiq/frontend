import { useCallback } from 'react'

import { PublicHeader } from '@/components/PublicHeader'
import { getBackendVersion } from '@/lib/api'
import { useRequest } from '@/hooks/useRequest'
// Vite inlines only this field at build time, so package.json stays the one
// place the dashboard's version lives (make release bumps it).
import { version as dashboardVersion } from '../../package.json'

// VersionPage shows which builds are running: the dashboard's, baked in at
// build time, and the backend's, from GET /version.
export function VersionPage() {
  const backend = useRequest(useCallback(() => getBackendVersion(), []))
  const backendVersion =
    backend.state === 'ready'
      ? backend.data
      : backend.state === 'error'
        ? 'Unavailable'
        : 'Loading…'

  return (
    <div className="min-h-screen bg-background surface-glow">
      <PublicHeader />
      <main className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:px-8">
        <div className="p-6 surface-raised">
          <h1 className="text-lg font-semibold tracking-tight">Version</h1>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Dashboard</dt>
            <dd className="font-mono">v{dashboardVersion}</dd>
            <dt className="text-muted-foreground">Backend</dt>
            <dd
              className="font-mono"
              aria-busy={backend.state === 'loading'}
            >
              {backendVersion}
            </dd>
          </dl>
        </div>
      </main>
    </div>
  )
}
