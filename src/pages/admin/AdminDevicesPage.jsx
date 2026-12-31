import { useCallback, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'
import { cn } from '@/lib/utils'

import {
  AdminPage,
  firmwareLabel,
  ListControls,
  PAGE_SIZE,
  Pager,
  RequestState,
  userName,
} from './shared'

const VISIBILITIES = [
  { value: '', label: 'All' },
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
]

export function AdminDevicesPage() {
  const { adminListAllDevices } = useApi()
  const [search, setSearch] = useState({ query: '', visibility: '', offset: 0 })
  const devices = useRequest(
    useCallback(
      () => adminListAllDevices({ ...search, limit: PAGE_SIZE }),
      [adminListAllDevices, search],
    ),
  )

  return (
    <AdminPage
      title="Monitors"
      subtitle="Every monitor and who owns it"
      crumbs={[{ label: 'Monitors' }]}
    >
      <ListControls
        id="admin-device-search"
        label="Name or device ID"
        onSearch={(query) => setSearch((prev) => ({ ...prev, query, offset: 0 }))}
        filter={{
          label: 'Visibility',
          options: VISIBILITIES,
          value: search.visibility,
          onChange: (visibility) => setSearch((prev) => ({ ...prev, visibility, offset: 0 })),
        }}
      />
      <RequestState
        request={devices}
        label="the monitors"
      >
        <DeviceList
          result={devices.data}
          search={search}
          onPage={(offset) => setSearch((prev) => ({ ...prev, offset }))}
        />
      </RequestState>
    </AdminPage>
  )
}

function DeviceList({ result, search, onPage }) {
  const { devices, total } = result
  if (devices.length === 0) {
    const narrowed = search.query || search.visibility
    return (
      <div className="surface-raised">
        <EmptyState title={narrowed ? 'No monitor matches that' : 'No monitors yet'}>
          {narrowed
            ? 'Try another filter, or part of a name or device ID.'
            : 'Monitors show up here once someone adds one.'}
        </EmptyState>
      </div>
    )
  }
  return (
    <>
      <ul className="divide-y surface-raised">
        {devices.map((device) => (
          <li key={device.id}>
            <DeviceRow device={device} />
          </li>
        ))}
      </ul>
      <Pager
        offset={search.offset}
        count={devices.length}
        total={total}
        onPage={onPage}
      />
    </>
  )
}

// DeviceRow opens the monitor under its owner. Monitors from before accounts
// existed have no owner, and so no page to open.
function DeviceRow({ device }) {
  const { owner } = device
  const className = 'flex items-center gap-4 px-5 py-4'
  const content = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{device.name}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {owner ? userName(owner) : 'No owner'} · {firmwareLabel(device)}
        </span>
      </span>
      <Badge variant="outline">{device.is_public ? 'Public' : 'Private'}</Badge>
    </>
  )
  if (!owner) return <div className={className}>{content}</div>
  return (
    <Link
      to={`/app/admin/users/${owner.id}/devices/${device.id}`}
      className={cn(
        className,
        'transition-colors outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50',
      )}
    >
      {content}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  )
}
