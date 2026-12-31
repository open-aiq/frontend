import { useCallback, useState } from 'react'
import { ChevronRight, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Avatar } from '@/components/Avatar'
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog'
import { ErrorText, Spinner } from '@/components/feedback'
import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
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
import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'
import { deliveryResult } from '@/lib/delivery'
import { formatDate, shortAgo } from '@/lib/format'

import { UserBadges } from './AdminUsersPage'
import {
  AdminPage,
  changedFields,
  EditDialog,
  Facts,
  firmwareLabel,
  MissingSection,
  RequestState,
  SectionCard,
  useAction,
  userCrumbs,
  userMenu,
  userName,
} from './shared'

export function AdminUserPage() {
  const { adminGetUser } = useApi()
  const { userId, section } = useParams()
  const user = useRequest(useCallback(() => adminGetUser(userId), [adminGetUser, userId]))
  const name = user.data ? userName(user.data) : 'User'
  const menu = userMenu(userId, name)
  const current = menu.items.find((item) => item.slug === section)

  return (
    <AdminPage
      title={current?.label ?? 'User'}
      subtitle={user.data && name}
      crumbs={[...userCrumbs(userId, name), { label: current?.label ?? 'Not found' }]}
      menu={menu}
    >
      <RequestState
        request={user}
        label="this user"
        missing="Couldn’t find this user"
      >
        {!current && <MissingSection />}
        {user.data && current?.slug === undefined && current && (
          <>
            <NameCard
              user={user.data}
              onSaved={user.setData}
            />
            <AccountCard user={user.data} />
            <NotificationsCard userId={user.data.id} />
          </>
        )}
        {current?.slug === 'devices' && <MonitorsCard userId={userId} />}
        {user.data && current?.slug === 'access' && (
          <AccessCards
            user={user.data}
            onSaved={user.setData}
          />
        )}
      </RequestState>
    </AdminPage>
  )
}

function NameCard({ user, onSaved }) {
  const [editing, setEditing] = useState(false)
  return (
    <SectionCard
      title="Name"
      onEdit={() => setEditing(true)}
    >
      <div className="flex items-center gap-4">
        <Avatar
          imageUrl={user.image_url}
          name={userName(user)}
          className="size-14 text-base"
        />
        <p className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">{userName(user)}</span>
          <UserBadges user={user} />
        </p>
      </div>
      {editing && (
        <NameDialog
          user={user}
          onSaved={onSaved}
          onClose={() => setEditing(false)}
        />
      )}
    </SectionCard>
  )
}

function NameDialog({ user, onSaved, onClose }) {
  const { adminUpdateUser } = useApi()
  const [first, setFirst] = useState(user.first_name)
  const [last, setLast] = useState(user.last_name)
  const patch = changedFields(user, { first_name: first.trim(), last_name: last.trim() })

  async function handleSave() {
    onSaved(await adminUpdateUser(user.id, patch))
    toast.success('Name saved')
  }

  return (
    <EditDialog
      title="Edit name"
      description="They get a notification when you save."
      fallback="Couldn’t save the name. Give it another try in a moment."
      disabled={Object.keys(patch).length === 0}
      onSubmit={handleSave}
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label htmlFor="admin-first-name">First name</Label>
        <Input
          id="admin-first-name"
          value={first}
          onChange={(e) => setFirst(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="admin-last-name">Last name</Label>
        <Input
          id="admin-last-name"
          value={last}
          onChange={(e) => setLast(e.target.value)}
          maxLength={100}
          autoComplete="off"
        />
      </div>
    </EditDialog>
  )
}

function AccountCard({ user }) {
  return (
    <SectionCard title="Account">
      <Facts
        items={[
          ['Email', user.email || 'No email'],
          ['Joined', formatDate(user.created_at) ?? 'Unknown'],
          ['Last active', user.last_active_at ? shortAgo(user.last_active_at) : 'Not active yet'],
          ['Monitors', user.monitor_count],
        ]}
      />
    </SectionCard>
  )
}

function NotificationsCard({ userId }) {
  const { adminTestNotification } = useApi()
  const [result, setResult] = useState({})
  const { busy, error, run } = useAction()

  function handleSend() {
    setResult({})
    return run(
      async () => setResult(deliveryResult(await adminTestNotification(userId))),
      'Couldn’t send the notification. Give it another try in a moment.',
    )
  }

  return (
    <SectionCard
      title="Notifications"
      description="Send a test to every phone this account uses. It says nothing changed."
    >
      <Button
        variant="outline"
        onClick={handleSend}
        disabled={busy}
      >
        <Spinner when={busy} /> Send test notification
      </Button>
      <p
        role="status"
        className="mt-3 text-sm text-muted-foreground empty:hidden"
      >
        {result.sent}
      </p>
      <ErrorText className="mt-3">{error || result.error}</ErrorText>
    </SectionCard>
  )
}

function MonitorsCard({ userId }) {
  const { adminListDevices } = useApi()
  const devices = useRequest(
    useCallback(() => adminListDevices(userId), [adminListDevices, userId]),
  )
  return (
    <RequestState
      request={devices}
      label="the monitors"
    >
      <Card>
        <CardHeader>
          <CardTitle>Monitors</CardTitle>
          <CardDescription>Open one to see its readings, logs and settings.</CardDescription>
        </CardHeader>
        <CardContent>
          {devices.data?.length === 0 ? (
            <EmptyState
              illustration={false}
              className="py-8"
              title="No monitors yet"
            />
          ) : (
            <ul className="divide-y">
              {devices.data?.map((device) => (
                <li key={device.id}>
                  <Link
                    to={`/app/admin/users/${userId}/devices/${device.id}`}
                    className="flex items-center gap-4 rounded-lg px-2 py-3 transition-colors outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{device.name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {firmwareLabel(device)}
                      </span>
                    </span>
                    <Badge variant="outline">{device.is_public ? 'Public' : 'Private'}</Badge>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </RequestState>
  )
}

// AccessCards suspend, restore and delete the account. Admins are off limits
// here, as the backend enforces.
function AccessCards({ user, onSaved }) {
  const { adminSuspendUser, adminUnsuspendUser, adminDeleteUser } = useApi()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState(null)
  const { busy, error, run, clearError } = useAction()
  const name = userName(user)

  function openDialog(value) {
    clearError()
    setDialog(value)
  }

  async function handleSuspend() {
    const ok = await run(async () => {
      onSaved(await adminSuspendUser(user.id))
      toast.success(`Suspended ${name}`)
    }, 'Couldn’t suspend the account. Give it another try in a moment.')
    if (ok) setDialog(null)
  }

  const handleRestore = () =>
    run(async () => {
      onSaved(await adminUnsuspendUser(user.id))
      toast.success(`Restored ${name}`)
    }, 'Couldn’t restore the account. Give it another try in a moment.')

  async function handleDelete() {
    const ok = await run(async () => {
      await adminDeleteUser(user.id)
      toast.success(`Deleted ${name}`)
    }, 'Couldn’t delete the account. Give it another try in a moment.')
    if (ok) navigate('/app/admin')
  }

  if (user.is_admin) {
    return (
      <SectionCard
        title="Account access"
        description="Admins can’t be suspended or deleted. Remove their admin access first."
      />
    )
  }

  return (
    <>
      <SectionCard
        title="Sign-in"
        description={
          user.suspended
            ? 'This account is suspended. Its monitors keep recording.'
            : 'Suspending blocks sign-in, and can be undone.'
        }
      >
        {user.suspended ? (
          <Button
            variant="outline"
            onClick={handleRestore}
            disabled={busy}
          >
            <Spinner when={busy && !dialog} /> Restore account
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => openDialog('suspend')}
            disabled={busy}
          >
            Suspend account
          </Button>
        )}
        {!dialog && <ErrorText className="mt-3">{error}</ErrorText>}
      </SectionCard>
      <SectionCard
        title="Delete account"
        description="This removes the account, its monitors and their data. It can’t be undone."
        className="border-destructive/50"
      >
        <Button
          variant="destructive"
          onClick={() => openDialog('delete')}
          disabled={busy}
        >
          <Trash2 className="size-4" /> Delete account
        </Button>
      </SectionCard>

      <Dialog
        open={dialog === 'suspend'}
        onOpenChange={(open) => !busy && !open && setDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspend {name}?</DialogTitle>
            <DialogDescription>
              This signs them out everywhere and blocks sign-in until you restore the account. Their
              monitors keep recording, and the app tells them.
            </DialogDescription>
          </DialogHeader>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialog(null)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleSuspend}
              disabled={busy}
            >
              <Spinner when={busy} /> Suspend account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Delete ${name} permanently?`}
        description="This deletes the account and everything in it, and it can’t be undone."
        items={['Their account and sign-in', 'Every monitor they own', 'All readings and logs']}
        phrase={user.email || user.id}
        actionLabel="Delete account and data"
        busy={busy}
        error={error}
        onConfirm={handleDelete}
      />
    </>
  )
}
