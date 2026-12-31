import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'

import { ErrorText, Spinner } from '@/components/feedback'
import { EmptyState } from '@/components/states'
import { Toggles } from '@/components/Toggles'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { formatDate } from '@/lib/format'

import { AdminPage, EditDialog, RequestState, useAction } from './shared'

const FILTERS = [
  { value: 'all', label: 'All', matches: () => true },
  { value: 'admins', label: 'Admins', matches: (admin) => Boolean(admin.joined_at) },
  { value: 'invited', label: 'Invited', matches: (admin) => !admin.joined_at },
]

export function AdminAdminsPage() {
  const { adminListAdmins } = useApi()
  const admins = useRequest(adminListAdmins)
  const [inviting, setInviting] = useState(false)
  const [filter, setFilter] = useState('all')
  const { matches } = FILTERS.find((item) => item.value === filter)
  return (
    <AdminPage
      title="Admins"
      subtitle="Who can use these pages"
      crumbs={[{ label: 'Admins' }]}
      action={
        admins.state === 'ready' && (
          <Button onClick={() => setInviting(true)}>
            <UserPlus className="size-4" /> Invite an admin
          </Button>
        )
      }
    >
      <Toggles
        label="Status"
        options={FILTERS}
        value={filter}
        onChange={setFilter}
      />
      <RequestState
        request={admins}
        label="the admins"
      >
        <AdminList
          admins={(admins.data ?? []).filter(matches)}
          onRemoved={(id) => admins.setData(admins.data.filter((admin) => admin.id !== id))}
        />
      </RequestState>
      {inviting && (
        <InviteDialog
          onInvited={(admin) => admins.setData([...admins.data, admin])}
          onClose={() => setInviting(false)}
        />
      )}
    </AdminPage>
  )
}

function InviteDialog({ onInvited, onClose }) {
  const { adminInviteAdmin } = useApi()
  const [email, setEmail] = useState('')
  const address = email.trim()

  async function handleInvite() {
    onInvited(await adminInviteAdmin(address))
    toast.success(`Invited ${address}`)
  }

  return (
    <EditDialog
      title="Invite an admin"
      description="Admins can see and change every account, and invite others. Someone without an account gets a sign-up email. Someone who has one gets access on their next visit, so let them know."
      submitLabel="Invite"
      fallback="Couldn’t send the invitation. Give it another try in a moment."
      disabled={!address}
      onSubmit={handleInvite}
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label htmlFor="admin-invite-email">Email</Label>
        <Input
          id="admin-invite-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="off"
          placeholder="sam@example.com"
        />
      </div>
    </EditDialog>
  )
}

function AdminList({ admins, onRemoved }) {
  const { adminRemoveAdmin } = useApi()
  const [removing, setRemoving] = useState(null)
  const { busy, error, run, clearError } = useAction()

  async function handleRemove() {
    const ok = await run(async () => {
      await adminRemoveAdmin(removing.id)
      toast.success(`Removed ${removing.email}`)
      onRemoved(removing.id)
    }, 'Couldn’t remove the admin. Give it another try in a moment.')
    if (ok) setRemoving(null)
  }

  if (admins.length === 0) {
    return (
      <div className="surface-raised">
        <EmptyState title="Nobody matches that">Try another filter.</EmptyState>
      </div>
    )
  }

  return (
    <>
      <ul className="divide-y surface-raised">
        {admins.map((admin) => (
          <li
            key={admin.id}
            className="flex items-center gap-4 px-5 py-4"
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate font-semibold">{admin.email}</span>
                {!admin.joined_at && <Badge variant="outline">Invited</Badge>}
              </span>
              <span className="block truncate text-sm text-muted-foreground">
                {admin.joined_at
                  ? `Joined ${formatDate(admin.joined_at)}`
                  : `Invited ${formatDate(admin.created_at)}`}
                {admin.invited_by && ` by ${admin.invited_by}`}
              </span>
            </span>
            <Button
              variant="outline"
              aria-label={`Remove ${admin.email}`}
              onClick={() => {
                clearError()
                setRemoving(admin)
              }}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>

      <Dialog
        open={Boolean(removing)}
        onOpenChange={(open) => !busy && !open && setRemoving(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this admin?</DialogTitle>
            <DialogDescription>
              {removing?.email} loses access to these pages. Their own account and monitors stay.
            </DialogDescription>
          </DialogHeader>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRemoving(null)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemove}
              disabled={busy}
            >
              <Spinner when={busy} /> Remove admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
