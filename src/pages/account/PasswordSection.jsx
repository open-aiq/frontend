import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { toast } from 'sonner'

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
import { Switch } from '@/components/ui/switch'
import { ErrorText, Spinner } from '@/components/feedback'

import { MethodSection, rowClass, useAccountAction } from './shared'

export function PasswordSection({ user, methods }) {
  const [dialog, setDialog] = useState(null) // 'password' | 'remove' | null
  // Kept while the dialog closes, so its title doesn't flip once a new
  // password is set.
  const [changing, setChanging] = useState(false)
  const enabled = user.passwordEnabled

  return (
    <MethodSection
      title="Password"
      icon={KeyRound}
    >
      <div className={`${rowClass} rounded-xl border`}>
        <span className="min-w-0 flex-1 text-sm text-muted-foreground">
          {enabled
            ? 'You can sign in with your email and password.'
            : 'Add one to sign in with your email and password.'}
        </span>
        <span className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setChanging(enabled)
              setDialog('password')
            }}
          >
            {enabled ? 'Change' : 'Set a password'}
          </Button>
          {enabled && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setDialog('remove')}
              disabled={methods <= 1}
            >
              Remove
            </Button>
          )}
        </span>
      </div>
      <PasswordDialog
        user={user}
        changing={changing}
        open={dialog === 'password'}
        onClose={() => setDialog(null)}
      />
      <RemovePasswordDialog
        user={user}
        open={dialog === 'remove'}
        onClose={() => setDialog(null)}
      />
    </MethodSection>
  )
}

function PasswordDialog({ user, changing, open, onClose }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [signOutOthers, setSignOutOthers] = useState(true)
  const { busy, error, setError, run, reverify } = useAccountAction()
  const mismatch = confirm.length > 0 && next !== confirm

  function reset() {
    setCurrent('')
    setNext('')
    setConfirm('')
    setSignOutOthers(true)
    setError('')
  }

  function handleOpenChange(value) {
    if (busy !== null || value) return
    reset()
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!next || next !== confirm) return
    const ok = await run('password', () =>
      reverify(() =>
        user.updatePassword({
          newPassword: next,
          ...(changing ? { currentPassword: current } : {}),
          signOutOfOtherSessions: signOutOthers,
        }),
      ),
    )
    if (!ok) return
    toast.success(changing ? 'Password changed' : 'Password set')
    reset()
    onClose()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={busy === null}
      >
        <DialogHeader>
          <DialogTitle>{changing ? 'Change your password' : 'Set a password'}</DialogTitle>
          <DialogDescription>
            A few unrelated words make a password that’s strong and easy to remember.
          </DialogDescription>
        </DialogHeader>
        <form
          id="account-password-form"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {changing && (
            <div className="space-y-2">
              <Label htmlFor="account-current-password">Current password</Label>
              <Input
                id="account-current-password"
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                disabled={busy !== null}
                autoComplete="current-password"
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="account-new-password">New password</Label>
            <Input
              id="account-new-password"
              type="password"
              value={next}
              onChange={(e) => {
                setNext(e.target.value)
                setError('')
              }}
              disabled={busy !== null}
              autoComplete="new-password"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="account-confirm-password">Type it again</Label>
            <Input
              id="account-confirm-password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={busy !== null}
              autoComplete="new-password"
              required
              aria-invalid={mismatch}
              aria-describedby={mismatch ? 'account-password-mismatch' : undefined}
            />
            {mismatch && (
              <p
                id="account-password-mismatch"
                className="text-sm text-destructive"
              >
                Those two don’t match yet.
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="account-sign-out-others">Sign out everywhere else</Label>
              <p className="text-sm text-muted-foreground">
                Your other browsers and phones will need the new password.
              </p>
            </div>
            <Switch
              id="account-sign-out-others"
              checked={signOutOthers}
              onCheckedChange={setSignOutOthers}
              disabled={busy !== null}
            />
          </div>
          <ErrorText>{error}</ErrorText>
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={busy !== null}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="account-password-form"
            disabled={busy !== null || !next || next !== confirm || (changing && !current)}
          >
            <Spinner when={busy === 'password'} />
            {changing ? 'Change password' : 'Set password'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RemovePasswordDialog({ user, open, onClose }) {
  const [current, setCurrent] = useState('')
  const { busy, error, setError, run, reverify } = useAccountAction()

  function handleOpenChange(value) {
    if (busy !== null || value) return
    setCurrent('')
    setError('')
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!current) return
    const ok = await run('remove', () =>
      reverify(() => user.removePassword({ currentPassword: current })),
    )
    if (!ok) return
    toast.success('Password removed')
    setCurrent('')
    onClose()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={busy === null}
      >
        <DialogHeader>
          <DialogTitle>Remove your password?</DialogTitle>
          <DialogDescription>
            You’ll sign in with your other methods instead. You can set a new password any time.
          </DialogDescription>
        </DialogHeader>
        <form
          id="account-remove-password-form"
          onSubmit={handleSubmit}
          className="space-y-2"
        >
          <Label htmlFor="account-remove-password">Current password</Label>
          <Input
            id="account-remove-password"
            type="password"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value)
              setError('')
            }}
            disabled={busy !== null}
            autoComplete="current-password"
            autoFocus
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'account-remove-password-error' : undefined}
          />
          <ErrorText id="account-remove-password-error">{error}</ErrorText>
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={busy !== null}
          >
            Keep it
          </Button>
          <Button
            type="submit"
            form="account-remove-password-form"
            variant="destructive"
            disabled={busy !== null || !current}
          >
            <Spinner when={busy === 'remove'} />
            Remove password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
