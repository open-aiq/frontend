import { useState } from 'react'
import { Mail, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isVerified } from '@/lib/account'
import { ErrorText, Spinner } from '@/components/feedback'

import { MethodSection, listClass, rowClass, useAccountAction } from './shared'

export function EmailSection({ user, methods }) {
  const { busy, error, run, reverify } = useAccountAction()
  const [adding, setAdding] = useState(false)
  // The address waiting for its code, after you add it or ask to verify it.
  const [verifying, setVerifying] = useState(null)
  const emails = user.emailAddresses ?? []

  async function makePrimary(email) {
    const ok = await run(`primary:${email.id}`, () =>
      reverify(() => user.update({ primaryEmailAddressId: email.id })),
    )
    if (ok) toast.success(`${email.emailAddress} is now your primary email`)
  }

  async function remove(email) {
    const ok = await run(`remove:${email.id}`, async () => {
      await reverify(() => email.destroy())
      await user.reload()
    })
    if (!ok) return
    if (verifying?.id === email.id) setVerifying(null)
    toast.success(`Removed ${email.emailAddress}`)
  }

  async function verify(email) {
    const ok = await run(`verify:${email.id}`, () =>
      email.prepareVerification({ strategy: 'email_code' }),
    )
    if (!ok) return
    setAdding(false)
    setVerifying(email)
  }

  return (
    <MethodSection
      title="Email addresses"
      icon={Mail}
    >
      {emails.length > 0 && (
        <ul className={listClass}>
          {emails.map((email) => {
            const primary = email.id === user.primaryEmailAddressId
            const verified = isVerified(email)
            const removable = !primary && (!verified || methods > 1)
            return (
              <li
                key={email.id}
                className={rowClass}
              >
                <span className="min-w-0 flex-1 text-sm break-all">{email.emailAddress}</span>
                <span className="flex flex-wrap gap-1.5">
                  {primary && <Badge variant="secondary">Primary</Badge>}
                  <Badge variant="outline">{verified ? 'Verified' : 'Unverified'}</Badge>
                </span>
                <span className="flex items-center gap-1">
                  {!verified && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => verify(email)}
                      disabled={busy !== null}
                    >
                      <Spinner when={busy === `verify:${email.id}`} />
                      Verify
                    </Button>
                  )}
                  {verified && !primary && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => makePrimary(email)}
                      disabled={busy !== null}
                    >
                      <Spinner when={busy === `primary:${email.id}`} />
                      Make primary
                    </Button>
                  )}
                  {!primary && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => remove(email)}
                      disabled={busy !== null || !removable}
                      aria-label={`Remove ${email.emailAddress}`}
                      title={`Remove ${email.emailAddress}`}
                    >
                      <Spinner
                        when={busy === `remove:${email.id}`}
                        icon={Trash2}
                      />
                    </Button>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {emails.length > 1 && (
        <p className="text-xs text-muted-foreground">
          To remove your primary address, make another one primary first.
        </p>
      )}

      {verifying ? (
        <VerifyEmailForm
          user={user}
          email={verifying}
          onDone={() => setVerifying(null)}
        />
      ) : adding ? (
        <AddEmailForm
          user={user}
          onCancel={() => setAdding(false)}
          onAdded={(email) => {
            setAdding(false)
            setVerifying(email)
          }}
        />
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAdding(true)}
          disabled={busy !== null}
        >
          <Plus /> Add an email address
        </Button>
      )}
      <ErrorText>{error}</ErrorText>
    </MethodSection>
  )
}

function AddEmailForm({ user, onCancel, onAdded }) {
  const [address, setAddress] = useState('')
  const { busy, error, setError, run, reverify } = useAccountAction()

  async function handleSubmit(e) {
    e.preventDefault()
    const email = address.trim()
    if (!email) return
    let created = null
    const ok = await run('add', async () => {
      created = await reverify(() => user.createEmailAddress({ email }))
      await user.reload()
      await created.prepareVerification({ strategy: 'email_code' })
    })
    if (ok) onAdded(created)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-xl border bg-muted/30 p-3"
    >
      <Label htmlFor="account-new-email">New email address</Label>
      <p className="text-sm text-muted-foreground">You’ll get a code there to check it’s yours.</p>
      <div className="flex flex-wrap gap-2">
        <Input
          id="account-new-email"
          type="email"
          value={address}
          onChange={(e) => {
            setAddress(e.target.value)
            setError('')
          }}
          disabled={busy !== null}
          autoComplete="email"
          autoFocus
          className="min-w-48 flex-1"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'account-new-email-error' : undefined}
        />
        <Button
          type="submit"
          disabled={busy !== null || !address.trim()}
        >
          <Spinner when={busy === 'add'} />
          Send code
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={busy !== null}
        >
          Cancel
        </Button>
      </div>
      <ErrorText id="account-new-email-error">{error}</ErrorText>
    </form>
  )
}

function VerifyEmailForm({ user, email, onDone }) {
  const [code, setCode] = useState('')
  const { busy, error, setError, run } = useAccountAction()

  async function handleSubmit(e) {
    e.preventDefault()
    const value = code.trim()
    if (!value) return
    const ok = await run('verify', async () => {
      await email.attemptVerification({ code: value })
      await user.reload()
    })
    if (!ok) return
    toast.success(`${email.emailAddress} is verified`)
    onDone()
  }

  async function resend() {
    const ok = await run('resend', () => email.prepareVerification({ strategy: 'email_code' }))
    if (ok) toast.success('New code sent')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-xl border bg-muted/30 p-3"
    >
      <Label htmlFor="account-email-code">Verification code</Label>
      <p className="text-sm text-muted-foreground">
        A code is on its way to{' '}
        <span className="font-medium text-foreground">{email.emailAddress}</span>. It can take a
        minute to arrive, so check your spam folder too.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          id="account-email-code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            setError('')
          }}
          disabled={busy !== null}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          className="w-36 font-mono tracking-widest"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'account-email-code-error' : undefined}
        />
        <Button
          type="submit"
          disabled={busy !== null || !code.trim()}
        >
          <Spinner when={busy === 'verify'} />
          Verify
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={resend}
          disabled={busy !== null}
        >
          <Spinner when={busy === 'resend'} />
          Send a new code
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onDone}
          disabled={busy !== null}
        >
          Later
        </Button>
      </div>
      <ErrorText id="account-email-code-error">{error}</ErrorText>
    </form>
  )
}
