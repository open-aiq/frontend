import { useCallback, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog'
import { ErrorText, Spinner } from '@/components/feedback'
import { HistoryPanel } from '@/components/HistoryPanel'
import { MonitorReadings } from '@/components/readings'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Toggles } from '@/components/Toggles'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRequest } from '@/hooks/useRequest'
import { ApiError, useApi } from '@/lib/api'
import { errorKind, errorMessage } from '@/lib/errors'
import { formatDate } from '@/lib/format'

import {
  AdminPage,
  changedFields,
  deviceMenu,
  EditDialog,
  Facts,
  firmwareLabel,
  MissingSection,
  RequestState,
  SectionCard,
  SwitchRow,
  useAction,
  userCrumbs,
  userName,
} from './shared'

export function AdminDevicePage() {
  const { adminGetUser, adminListDevices, adminDeviceHistorical } = useApi()
  const { userId, id, section } = useParams()
  // There's no route for one device, so find it in the user's list.
  const device = useRequest(
    useCallback(async () => {
      const found = (await adminListDevices(userId)).find((item) => item.id === id)
      if (!found) throw new ApiError(404)
      return found
    }, [adminListDevices, userId, id]),
  )
  // Only names the owner in the trail, so a failure doesn't matter.
  const owner = useRequest(useCallback(() => adminGetUser(userId), [adminGetUser, userId]))
  const loadHistory = useCallback(
    (timeline) => adminDeviceHistorical(userId, id, timeline),
    [adminDeviceHistorical, userId, id],
  )
  const ownerName = owner.data ? userName(owner.data) : 'User'
  const name = device.data?.name ?? 'Monitor'
  const menu = deviceMenu(userId, id, name)
  const current = menu.items.find((item) => item.slug === section)

  return (
    <AdminPage
      title={current?.label ?? 'Monitor'}
      subtitle={device.data && `${name} · ${firmwareLabel(device.data)}`}
      crumbs={[
        ...userCrumbs(userId, ownerName),
        { label: 'Monitors', to: `/app/admin/users/${userId}/devices` },
        { label: name, to: menu.items[0].to },
        { label: current?.label ?? 'Not found' },
      ]}
      menu={menu}
    >
      <RequestState
        request={device}
        label="this monitor"
        missing="Couldn’t find this monitor"
      >
        {!current && <MissingSection />}
        {device.data && current && current.slug === undefined && (
          <CurrentCard
            userId={userId}
            device={device.data}
          />
        )}
        {current?.slug === 'history' && <HistoryPanel load={loadHistory} />}
        {current?.slug === 'locations' && (
          <LocationsCard
            userId={userId}
            id={id}
          />
        )}
        {current?.slug === 'logs' && (
          <LogsCard
            userId={userId}
            id={id}
          />
        )}
        {device.data && current?.slug === 'settings' && (
          <>
            <DetailsCard
              userId={userId}
              device={device.data}
              onSaved={device.setData}
            />
            <SharingCard
              userId={userId}
              device={device.data}
              onSaved={device.setData}
            />
            <DeleteCard
              userId={userId}
              device={device.data}
            />
          </>
        )}
      </RequestState>
    </AdminPage>
  )
}

const SAVE_FAILED = 'Couldn’t save the settings. Give it another try in a moment.'

function DetailsCard({ userId, device, onSaved }) {
  const [editing, setEditing] = useState(false)
  return (
    <SectionCard
      title="Details"
      onEdit={() => setEditing(true)}
    >
      <Facts
        items={[
          ['Name', device.name],
          ['Placement', device.is_outdoor ? 'Outdoor' : 'Indoor'],
          [
            'Device ID',
            <code
              key="id"
              className="font-mono break-all"
            >
              {device.device_id}
            </code>,
          ],
        ]}
      />
      {editing && (
        <DetailsDialog
          userId={userId}
          device={device}
          onSaved={onSaved}
          onClose={() => setEditing(false)}
        />
      )}
    </SectionCard>
  )
}

function DetailsDialog({ userId, device, onSaved, onClose }) {
  const { adminUpdateDevice } = useApi()
  const [name, setName] = useState(device.name)
  const [outdoor, setOutdoor] = useState(device.is_outdoor)
  const patch = changedFields(device, { name: name.trim(), is_outdoor: outdoor })

  async function handleSave() {
    onSaved(await adminUpdateDevice(userId, device.id, patch))
    toast.success('Settings saved')
  }

  return (
    <EditDialog
      title="Edit details"
      description="The owner gets a notification when you save."
      fallback={SAVE_FAILED}
      disabled={!name.trim() || Object.keys(patch).length === 0}
      onSubmit={handleSave}
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label htmlFor="admin-device-name">Name</Label>
        <Input
          id="admin-device-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
      </div>
      <SwitchRow
        id="admin-device-outdoor"
        label="Outdoor monitor"
        description="The monitor is installed outdoors."
        checked={outdoor}
        onCheckedChange={setOutdoor}
      />
    </EditDialog>
  )
}

// SharingCard can turn sharing off, never on, as the backend enforces.
function SharingCard({ userId, device, onSaved }) {
  const [editing, setEditing] = useState(false)
  return (
    <SectionCard
      title="Sharing"
      description={
        device.is_public
          ? 'You can turn sharing off. Only the owner can turn it on.'
          : 'Only the owner can turn sharing on.'
      }
      onEdit={device.is_public ? () => setEditing(true) : undefined}
    >
      <Facts
        items={[
          ['Readings', device.is_public ? 'Public' : 'Private'],
          ['Exact location', device.is_location_public ? 'Public' : 'Private'],
        ]}
      />
      {editing && (
        <SharingDialog
          userId={userId}
          device={device}
          onSaved={onSaved}
          onClose={() => setEditing(false)}
        />
      )}
    </SectionCard>
  )
}

function SharingDialog({ userId, device, onSaved, onClose }) {
  const { adminUpdateDevice } = useApi()
  const [isPublic, setIsPublic] = useState(device.is_public)
  const [isLocationPublic, setIsLocationPublic] = useState(device.is_location_public)
  const patch = changedFields(device, {
    is_public: isPublic,
    is_location_public: isPublic && isLocationPublic,
  })

  async function handleSave() {
    onSaved(await adminUpdateDevice(userId, device.id, patch))
    toast.success('Sharing saved')
  }

  return (
    <EditDialog
      title="Edit sharing"
      description="Only the owner can turn sharing back on. They get a notification when you save."
      fallback={SAVE_FAILED}
      disabled={Object.keys(patch).length === 0}
      onSubmit={handleSave}
      onClose={onClose}
    >
      <SwitchRow
        id="admin-device-public"
        label="Public monitor"
        description="Anyone can see its readings."
        checked={isPublic}
        onCheckedChange={setIsPublic}
      />
      <SwitchRow
        id="admin-device-location-public"
        label="Exact location"
        description="Its exact spot shows on the community map."
        checked={isPublic && isLocationPublic}
        disabled={!isPublic || !device.is_location_public}
        onCheckedChange={setIsLocationPublic}
      />
    </EditDialog>
  )
}

function CurrentCard({ userId, device }) {
  const { adminDeviceCurrent } = useApi()
  const current = useRequest(
    useCallback(
      () => adminDeviceCurrent(userId, device.id),
      [adminDeviceCurrent, userId, device.id],
    ),
  )
  const empty = current.state === 'error' && errorKind(current.error) === 'no-readings'
  return (
    <Card>
      <CardHeader>
        <CardTitle>Current readings</CardTitle>
        <CardDescription>Averages over the last hour.</CardDescription>
      </CardHeader>
      <CardContent>
        {current.state === 'loading' && <MonitorReadings loading />}
        {empty && <EmptyState title="No readings yet">This monitor hasn’t sent any.</EmptyState>}
        {current.state === 'error' && !empty && (
          <ErrorState
            compact
            title="Couldn’t load the latest readings"
            onRetry={current.retry}
          />
        )}
        {current.state === 'ready' && (
          <MonitorReadings
            current={current.data}
            device={device}
            subject="This monitor"
          />
        )}
      </CardContent>
    </Card>
  )
}

const SOURCES = { app: 'Set in the app', monitor: 'Sent by the monitor' }

// LocationsCard lists where the monitor has been. The backend sends the newest
// first, so the first one is current.
function LocationsCard({ userId, id }) {
  const { adminDeviceLocations } = useApi()
  const locations = useRequest(
    useCallback(() => adminDeviceLocations(userId, id), [adminDeviceLocations, userId, id]),
  )
  return (
    <Card>
      <CardHeader>
        <CardTitle>Location history</CardTitle>
        <CardDescription>The 50 latest places, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        {locations.state === 'loading' && <LoadingState label="Loading locations" />}
        {locations.state === 'error' && (
          <ErrorState
            compact
            title="Couldn’t load the locations"
            onRetry={locations.retry}
          />
        )}
        {locations.state === 'ready' && locations.data.length === 0 && (
          <EmptyState
            illustration={false}
            className="py-8"
            title="No location set yet"
          />
        )}
        {locations.state === 'ready' && locations.data.length > 0 && (
          <ol className="divide-y">
            {locations.data.map((location, index) => {
              const coordinates = `${location.lat}, ${location.lon}`
              return (
                <li
                  key={location.id}
                  className="space-y-1 py-3 first:pt-0 last:pb-0"
                >
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="min-w-0 break-words">{location.address || coordinates}</span>
                    {index === 0 && <Badge variant="secondary">Current</Badge>}
                  </p>
                  {location.address && (
                    <p className="text-sm text-muted-foreground">{coordinates}</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {SOURCES[location.source] ?? location.source} ·{' '}
                    <time dateTime={location.taken_at}>
                      {formatDate(location.taken_at, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                  </p>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

const LEVELS = { warn: 'secondary', error: 'destructive' }

// LogsCard filters by the levels and tags this monitor has logs with. One with
// nothing to choose between is left out, as are both if they don't load.
function LogsCard({ userId, id }) {
  const { adminDeviceLogFilters } = useApi()
  const [level, setLevel] = useState('')
  const [tag, setTag] = useState('')
  const filters = useRequest(
    useCallback(() => adminDeviceLogFilters(userId, id), [adminDeviceLogFilters, userId, id]),
  )
  const { levels = [], tags = [] } = filters.data ?? {}
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent logs</CardTitle>
        <CardDescription>What the monitor reported, newest first.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {(levels.length > 1 || tags.length > 1) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {levels.length > 1 && (
              <Toggles
                label="Level"
                options={[
                  { value: '', label: 'All' },
                  ...levels.map((value) => ({
                    value,
                    label: value[0].toUpperCase() + value.slice(1),
                  })),
                ]}
                value={level}
                onChange={setLevel}
              />
            )}
            {tags.length > 1 && (
              <Select
                value={tag}
                onValueChange={setTag}
              >
                <SelectTrigger
                  size="sm"
                  aria-label="Tag"
                >
                  <SelectValue>{tag || 'All tags'}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All tags</SelectItem>
                  {tags.map((value) => (
                    <SelectItem
                      key={value}
                      value={value}
                    >
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}
        {/* Each choice is its own list, so changing it drops the loaded pages. */}
        <LogList
          key={`${level} ${tag}`}
          userId={userId}
          id={id}
          level={level}
          tag={tag}
        />
      </CardContent>
    </Card>
  )
}

function LogList({ userId, id, level, tag }) {
  const { adminDeviceLogs } = useApi()
  const [older, setOlder] = useState({ logs: [], next: undefined })
  const { busy, error, run } = useAction()
  const first = useRequest(
    useCallback(
      () => adminDeviceLogs(userId, id, { only: level, tag }),
      [adminDeviceLogs, userId, id, level, tag],
    ),
  )
  const logs = [...(first.data?.logs ?? []), ...older.logs]
  const next = older.next === undefined ? first.data?.next : older.next

  const loadOlder = () =>
    run(async () => {
      const page = await adminDeviceLogs(userId, id, { only: level, tag, before: next })
      setOlder((prev) => ({ logs: [...prev.logs, ...page.logs], next: page.next }))
    }, 'Couldn’t load older logs. Give it another try in a moment.')

  return (
    <>
      {first.state === 'loading' && <LoadingState label="Loading logs" />}
      {first.state === 'error' && (
        <ErrorState
          compact
          title="Couldn’t load the logs"
          onRetry={first.retry}
        />
      )}
      {first.state === 'ready' && logs.length === 0 && (
        <EmptyState
          illustration={false}
          className="py-8"
          title={level || tag ? 'No logs match that' : 'No logs yet'}
        />
      )}
      {logs.length > 0 && (
        <ul className="divide-y">
          {logs.map((log) => (
            <li
              key={log.id}
              className="space-y-1 py-2.5"
            >
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant={LEVELS[log.level] ?? 'outline'}>{log.level}</Badge>
                {log.tag && <span>{log.tag}</span>}
                <time dateTime={log.device_ts ?? log.created_at}>
                  {formatDate(log.device_ts ?? log.created_at, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </p>
              <p className="font-mono text-sm break-words">{log.message}</p>
            </li>
          ))}
        </ul>
      )}
      <ErrorText>{error}</ErrorText>
      {next != null && (
        <Button
          variant="outline"
          onClick={loadOlder}
          disabled={busy}
        >
          <Spinner when={busy} /> Load older logs
        </Button>
      )}
    </>
  )
}

function DeleteCard({ userId, device }) {
  const { adminDeleteDevice } = useApi()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setBusy(true)
    setError('')
    try {
      await adminDeleteDevice(userId, device.id)
      toast.success(`Deleted "${device.name}"`)
      navigate(`/app/admin/users/${userId}`)
    } catch (err) {
      setError(errorMessage(err, 'Couldn’t delete the monitor. Give it another try in a moment.'))
      setBusy(false)
    }
  }

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle>Delete monitor</CardTitle>
        <CardDescription>
          Deleting a monitor removes it for good. It can’t upload readings after that.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="destructive"
          onClick={() => setOpen(true)}
          disabled={busy}
        >
          <Trash2 className="size-4" /> Delete monitor
        </Button>
      </CardContent>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value)
          if (!value) setError('')
        }}
        title={`Delete ${device.name} permanently?`}
        description="This deletes the monitor and all its data, and it can’t be undone."
        items={['Its name and settings', 'Its readings, logs and update history']}
        phrase={device.name}
        actionLabel="Delete monitor and data"
        busy={busy}
        error={error}
        onConfirm={handleDelete}
      />
    </Card>
  )
}
