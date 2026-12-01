import { Link2 } from 'lucide-react'
import { toast } from 'sonner'

import { GitHubIcon } from '@/components/GitHubIcon'
import { GoogleIcon } from '@/components/GoogleIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isVerified } from '@/lib/account'
import { ErrorText, Spinner } from '@/components/feedback'

import { MethodSection, listClass, rowClass, useAccountAction } from './shared'

// The social accounts enabled in Clerk. Keep in step with the Clerk dashboard.
const PROVIDERS = [
  { provider: 'google', strategy: 'oauth_google', label: 'Google', icon: GoogleIcon },
  { provider: 'github', strategy: 'oauth_github', label: 'GitHub', icon: GitHubIcon },
]

export function ConnectionsSection({ user, methods }) {
  const { busy, error, run, reverify } = useAccountAction()
  const accounts = user.externalAccounts ?? []

  // Clerk hands back the provider's sign-in page; you come back here after.
  async function follow(account) {
    const url = account?.verification?.externalVerificationRedirectURL
    if (url) window.location.assign(url.href ?? String(url))
    else await user.reload()
  }

  async function connect({ strategy }) {
    await run(`connect:${strategy}`, async () => {
      const account = await reverify(() =>
        user.createExternalAccount({ strategy, redirectUrl: window.location.href }),
      )
      await follow(account)
    })
  }

  async function reconnect(account) {
    await run(`reconnect:${account.id}`, async () => {
      const updated = await reverify(() =>
        account.reauthorize({ redirectUrl: window.location.href }),
      )
      await follow(updated)
    })
  }

  async function disconnect(account, label) {
    const ok = await run(`disconnect:${account.id}`, async () => {
      await reverify(() => account.destroy())
      await user.reload()
    })
    if (ok) toast.success(`Disconnected ${label}`)
  }

  return (
    <MethodSection
      title="Connected accounts"
      icon={Link2}
    >
      <ul className={listClass}>
        {PROVIDERS.map(({ provider, strategy, label, icon: Icon }) => {
          const connected = accounts.filter((account) => account.provider === provider)
          const icon = (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
              <Icon className="size-4" />
            </span>
          )
          if (connected.length === 0) {
            return (
              <li
                key={provider}
                className={rowClass}
              >
                {icon}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-muted-foreground">Not connected</span>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => connect({ strategy })}
                  disabled={busy !== null}
                >
                  <Spinner when={busy === `connect:${strategy}`} />
                  Connect
                </Button>
              </li>
            )
          }
          return connected.map((account) => {
            const verified = isVerified(account)
            const removable = !verified || methods > 1
            return (
              <li
                key={account.id}
                className={rowClass}
              >
                {icon}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {account.emailAddress || account.username || 'Connected'}
                  </span>
                </span>
                {!verified && <Badge variant="outline">Not finished</Badge>}
                <span className="flex items-center gap-1">
                  {!verified && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => reconnect(account)}
                      disabled={busy !== null}
                    >
                      <Spinner when={busy === `reconnect:${account.id}`} />
                      Reconnect
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => disconnect(account, label)}
                    disabled={busy !== null || !removable}
                  >
                    <Spinner when={busy === `disconnect:${account.id}`} />
                    Disconnect
                  </Button>
                </span>
              </li>
            )
          })
        })}
      </ul>
      <ErrorText>{error}</ErrorText>
    </MethodSection>
  )
}
