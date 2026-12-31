import { useEffect, useState } from 'react'
import { useUser } from '@clerk/react'

import { useApi } from '@/lib/api'

// One answer per user until the page reloads, so moving between pages
// doesn't ask the backend again. Failures aren't kept.
const answers = new Map()

// useIsAdmin says whether to show the Admin link. It only decides what's
// shown: the backend checks every admin request itself.
export function useIsAdmin() {
  const { user } = useUser()
  const { getAdminMe } = useApi()
  const [isAdmin, setIsAdmin] = useState(false)
  const userId = user?.id

  useEffect(() => {
    if (!userId) return undefined
    let active = true
    if (!answers.has(userId)) {
      answers.set(
        userId,
        getAdminMe().then(
          () => true,
          (error) => {
            if (error?.status !== 403) answers.delete(userId)
            return false
          },
        ),
      )
    }
    answers.get(userId).then((value) => active && setIsAdmin(value))
    return () => {
      active = false
    }
  }, [userId, getAdminMe])

  return isAdmin
}
