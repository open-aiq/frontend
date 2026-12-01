import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, Copy, Loader2, MapPin, Trash2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'

import { AppShell } from '@/components/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DeviceMissingState, ErrorState, LoadingState } from '@/components/states'
import { useOwnedDevice } from '@/hooks/useOwnedDevice'
import { useApi } from '@/lib/api'
import { errorMessage } from '@/lib/errors'

export function DeviceSettingsPage() {
  const { deleteDevice } = useApi()
  const { id } = useParams()
  const navigate = useNavigate()
  const { device, state, retry, setDevice } = useOwnedDevice(id)

  const [deleting, setDeleting] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')

  async function handleDelete(e) {
    e.preventDefault()
    if (deleteConfirmation !== device.name) return

    setDeleting(true)
    try {
      await deleteDevice(id)
      toast.success(`Deleted "${device.name}"`)
      navigate('/app')
    } catch (err) {
      toast.error(
        errorMessage(err, 'Couldn’t delete the monitor. Give it another try in a moment.'),
      )
      setDeleting(false)
    }
  }

  function handleDeleteDialogChange(open) {
    if (deleting) return
    setDeleteDialogOpen(open)
    if (!open) setDeleteConfirmation('')
  }

  if (state === 'loading') {
    return (
      <AppShell
        backTo={`/app/devices/${id}`}
        backLabel="Back to the monitor"
        title="Monitor settings"
      >
        <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="p-5 surface-raised">
            <LoadingState label="Loading monitor settings" />
          </div>
        </main>
      </AppShell>
    )
  }

  if (state === 'error') {
    return (
      <AppShell
        backTo="/app"
        backLabel="Back to my monitors"
        title="Monitor settings"
      >
        <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="surface-raised">
            <ErrorState
              title="Couldn’t load this monitor"
              onRetry={retry}
            />
          </div>
        </main>
      </AppShell>
    )
  }

  if (state === 'missing') {
    return (
      <AppShell
        backTo="/app"
        backLabel="Back to my monitors"
        title="Monitor settings"
      >
        <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="surface-raised">
            <DeviceMissingState />
          </div>
        </main>
      </AppShell>
    )
  }

  return (
    <AppShell
      backTo={`/app/devices/${id}`}
      backLabel={`Back to ${device.name}`}
      title="Monitor settings"
      subtitle={device.name}
    >
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <main className="space-y-6">
          <GeneralSettings
            key={device.updated_at ?? device.id}
            device={device}
            onSaved={setDevice}
          />

          <Card>
            <CardHeader>
              <CardTitle>Device key</CardTitle>
              <CardDescription>
                Need a new key? Open this monitor in the Open AIQ mobile app. It replaces the key
                and sends it straight to the monitor over Bluetooth, so the secret never leaves your
                phone.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle>Danger zone</CardTitle>
              <CardDescription>
                Deleting a monitor removes it for good. It can’t upload readings after that.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="destructive"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={deleting}
              >
                {deleting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
                Delete monitor
              </Button>
            </CardContent>
          </Card>
        </main>

        <Dialog
          open={deleteDialogOpen}
          onOpenChange={handleDeleteDialogChange}
        >
          <DialogContent
            className="sm:max-w-lg"
            showCloseButton={!deleting}
          >
            <DialogHeader>
              <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <TriangleAlert className="size-5" />
              </div>
              <DialogTitle>Delete {device.name} permanently?</DialogTitle>
              <DialogDescription>
                This deletes the monitor and all its data, and it can’t be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <p className="font-medium text-destructive">Here’s what goes:</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>Its name and settings</li>
                <li>Its readings, logs and update history</li>
              </ul>
            </div>

            <form
              id="delete-device-form"
              onSubmit={handleDelete}
              className="space-y-2"
            >
              <Label htmlFor="delete-device-confirmation">
                Type <span className="font-mono font-semibold text-foreground">{device.name}</span>{' '}
                to confirm
              </Label>
              <Input
                id="delete-device-confirmation"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                disabled={deleting}
                autoComplete="off"
                autoFocus
              />
            </form>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDeleteDialogChange(false)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="delete-device-form"
                variant="destructive"
                disabled={deleting || deleteConfirmation !== device.name}
              >
                {deleting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
                Delete monitor and data
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  )
}

// formFrom is the settings form's starting point for a monitor.
function formFrom(device) {
  return {
    name: device.name,
    isOutdoor: device.is_outdoor,
    isPublic: device.is_public,
    isLocationPublic: device.is_location_public,
  }
}

// GeneralSettings is the name, ID and sharing form. The page keys it on the
// monitor's `updated_at`, so a save starts it fresh from what the server kept.
function GeneralSettings({ device, onSaved }) {
  const { updateDevice } = useApi()
  const [form, setForm] = useState(() => formFrom(device))
  const [saving, setSaving] = useState(false)
  const [nameError, setNameError] = useState('')
  const [copied, setCopied] = useState(false)
  const [locationDialogOpen, setLocationDialogOpen] = useState(false)
  const initial = formFrom(device)
  const dirty = Object.keys(initial).some((key) => initial[key] !== form[key])

  function update(patch) {
    setForm((prev) => ({ ...prev, ...patch }))
    if ('name' in patch) setNameError('')
  }

  async function handleSave(e) {
    e.preventDefault()
    const trimmed = form.name.trim()
    if (!trimmed) return

    setNameError('')
    setSaving(true)
    try {
      const updated = await updateDevice(device.id, {
        name: trimmed,
        is_outdoor: form.isOutdoor,
        is_public: form.isPublic,
        is_location_public: form.isPublic && form.isLocationPublic,
      })
      toast.success('Settings saved')
      onSaved(updated)
    } catch (err) {
      const violation = err.fieldError?.('body', 'name')
      if (violation) setNameError(violation.detail)
      toast.error(errorMessage(err, 'Couldn’t save the settings. Give it another try in a moment.'))
    } finally {
      setSaving(false)
    }
  }

  async function copyDeviceId() {
    try {
      await navigator.clipboard.writeText(device.device_id)
      setCopied(true)
      toast.success('Device ID copied')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Couldn’t copy it. Select the ID and copy it by hand.')
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Name, ID and visibility of this monitor.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSave}
            className="space-y-6"
          >
            <div className="space-y-2">
              <Label htmlFor="device-name">Name</Label>
              <Input
                id="device-name"
                value={form.name}
                onChange={(e) => update({ name: e.target.value })}
                maxLength={100}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'device-name-error' : undefined}
                placeholder="Living room"
              />
              {nameError && (
                <p
                  id="device-name-error"
                  className="text-sm text-destructive"
                  role="alert"
                >
                  {nameError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm leading-none font-medium">Device ID</p>
              <div className="flex items-center gap-2 rounded-lg border bg-muted/40 py-1 pr-1 pl-2.5">
                <code className="min-w-0 flex-1 font-mono text-sm break-all">
                  {device.device_id}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={copyDeviceId}
                  aria-label="Copy device ID"
                  title="Copy device ID"
                >
                  {copied ? <Check /> : <Copy />}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                How your monitor identifies itself. It’s handy when you’re asking for help.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="device-outdoor">Outdoor monitor</Label>
                <p className="text-sm text-muted-foreground">The monitor is installed outdoors.</p>
              </div>
              <Switch
                id="device-outdoor"
                checked={form.isOutdoor}
                onCheckedChange={(checked) => update({ isOutdoor: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="device-public">Public monitor</Label>
                <p className="text-sm text-muted-foreground">
                  Share this monitor’s readings publicly.
                </p>
              </div>
              <Switch
                id="device-public"
                checked={form.isPublic}
                onCheckedChange={(checked) => {
                  update(
                    checked ? { isPublic: true } : { isPublic: false, isLocationPublic: false },
                  )
                  if (!checked) setLocationDialogOpen(false)
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-highlight/50 bg-highlight/10 p-4">
              <div>
                <Label htmlFor="device-location-public">Share exact location</Label>
                <p className="text-sm text-muted-foreground">
                  Shows the exact spot your monitor last reported on the community map. Anyone can
                  download it.
                </p>
              </div>
              <Switch
                id="device-location-public"
                checked={form.isLocationPublic}
                disabled={!form.isPublic}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setLocationDialogOpen(true)
                  } else {
                    update({ isLocationPublic: false })
                  }
                }}
              />
            </div>

            <Button
              type="submit"
              disabled={saving || !dirty || !form.name.trim()}
            >
              {saving && <Loader2 className="size-4 animate-spin" />} Save changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Dialog
        open={locationDialogOpen}
        onOpenChange={setLocationDialogOpen}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex size-10 items-center justify-center rounded-full bg-highlight/20 text-primary">
              <MapPin className="size-5" />
            </div>
            <DialogTitle>Share this monitor’s exact location?</DialogTitle>
            <DialogDescription>
              The exact spot {device.name} last reported shows on the community map for anyone to
              see.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-highlight/50 bg-highlight/10 p-3 text-sm text-muted-foreground">
            Anyone can view and download this location. Only turn this on if everyone who lives or
            works there is happy for it to be public.
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocationDialogOpen(false)}
            >
              Keep location private
            </Button>
            <Button
              type="button"
              onClick={() => {
                update({ isLocationPublic: true })
                setLocationDialogOpen(false)
              }}
            >
              <MapPin className="size-4" />
              Share exact location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
