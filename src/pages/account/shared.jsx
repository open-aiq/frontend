import { useId, useState } from 'react'
import { useReverification } from '@clerk/react'

import { clerkErrorMessage, isReverificationCancelled } from '@/lib/account'

// useAccountAction runs one change at a time, with the key of the busy control
// and a readable error. `reverify` wraps a Clerk call so Clerk can ask you to
// confirm it's you first, then retries it.
export function useAccountAction() {
  const reverify = useReverification((action) => action())
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')

  async function run(key, action) {
    setBusy(key)
    setError('')
    try {
      await action()
      return true
    } catch (err) {
      if (!isReverificationCancelled(err)) setError(clerkErrorMessage(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  return { busy, error, setError, run, reverify }
}

export function MethodSection({ title, icon: Icon, children }) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="space-y-3"
    >
      <h3
        id={id}
        className="flex items-center gap-2 text-sm font-medium"
      >
        <Icon className="size-4 text-muted-foreground" />
        {title}
      </h3>
      {children}
    </section>
  )
}

export const listClass = 'divide-y divide-border rounded-xl border'
export const rowClass = 'flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5'
