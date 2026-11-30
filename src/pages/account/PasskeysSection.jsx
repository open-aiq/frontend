import { FingerprintPattern, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { ErrorText, Spinner } from '@/components/feedback'
import { formatDate } from '@/lib/format'

import { MethodSection, listClass, rowClass, useAccountAction } from './shared'

export function PasskeysSection({ user, methods }) {
  const { busy, error, run, reverify } = useAccountAction()

  async function remove(passkey) {
    const ok = await run(passkey.id, async () => {
      await reverify(() => passkey.delete())
      await user.reload()
    })
    if (ok) toast.success('Passkey removed')
  }

  return (
    <MethodSection
      title="Passkeys"
      icon={FingerprintPattern}
    >
      <ul className={listClass}>
        {user.passkeys.map((passkey) => {
          const lastUsed = formatDate(passkey.lastUsedAt)
          const added = formatDate(passkey.createdAt)
          const name = passkey.name || 'Passkey'
          return (
            <li
              key={passkey.id}
              className={rowClass}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium break-all">{name}</span>
                <span className="block text-xs text-muted-foreground">
                  {lastUsed ? `Last used ${lastUsed}` : added ? `Added ${added}` : 'Not used yet'}
                </span>
              </span>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => remove(passkey)}
                disabled={busy !== null || methods <= 1}
                aria-label={`Remove ${name}`}
                title={`Remove ${name}`}
              >
                <Spinner
                  when={busy === passkey.id}
                  icon={Trash2}
                />
              </Button>
            </li>
          )
        })}
      </ul>
      <ErrorText>{error}</ErrorText>
    </MethodSection>
  )
}
