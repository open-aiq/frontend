import { useState } from 'react'
import { toast } from 'sonner'

import { Avatar, displayName } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErrorText, Spinner } from '@/components/feedback'

import { useAccountAction } from './shared'

export function ProfileCard({ user }) {
  const name = displayName(user)
  const email = user.primaryEmailAddress?.emailAddress
  const [username, setUsername] = useState(user.username ?? '')
  const { busy, error, setError, run, reverify } = useAccountAction()
  const trimmed = username.trim()
  const changed = trimmed !== (user.username ?? '')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!trimmed || !changed) return
    const ok = await run('username', () => reverify(() => user.update({ username: trimmed })))
    if (ok) toast.success('Username saved')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>How you show up in Open AIQ.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar
            imageUrl={user.imageUrl}
            name={name}
            className="size-14 text-base"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold">{name}</p>
            {email && email !== name && (
              <p className="truncate text-sm text-muted-foreground">{email}</p>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-2"
        >
          <Label htmlFor="account-username">Username</Label>
          <div className="flex gap-2">
            <Input
              id="account-username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setError('')
              }}
              disabled={busy !== null}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'account-username-error' : undefined}
            />
            <Button
              type="submit"
              disabled={busy !== null || !trimmed || !changed}
            >
              <Spinner when={busy === 'username'} />
              Save
            </Button>
          </div>
          <ErrorText id="account-username-error">{error}</ErrorText>
        </form>
      </CardContent>
    </Card>
  )
}
