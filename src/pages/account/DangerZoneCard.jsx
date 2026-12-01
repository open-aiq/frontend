import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useClerk } from '@clerk/react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog'
import { Spinner } from '@/components/feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DELETE_ACCOUNT_CONFIRMATION } from '@/lib/account'
import { useApi } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { appPath } from '@/lib/paths'

const ACCOUNT_DELETE_FAILED = 'Couldn’t delete your account. Give it another try in a moment.'

export function DangerZoneCard() {
  const { deleteAccount } = useApi()
  const { signOut } = useClerk()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      await deleteAccount()
    } catch (err) {
      setError(errorMessage(err, ACCOUNT_DELETE_FAILED))
      setDeleting(false)
      return
    }
    toast.success('Your account is deleted. Thanks for measuring the air with Open AIQ.')
    try {
      await signOut({ redirectUrl: '/' })
    } catch {
      // The session usually goes with the account. Head home anyway.
      window.location.assign(appPath('/'))
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <>
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>
            Deleting your account removes your monitors and all their data for good.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={() => setOpen(true)}
            disabled={deleting}
          >
            <Spinner
              when={deleting}
              icon={Trash2}
            />
            Delete account
          </Button>
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value)
          if (!value) setError('')
        }}
        title="Delete your account?"
        description="This deletes everything, and it can’t be undone. Your monitors will stop uploading readings."
        items={[
          'Every monitor on your account',
          'Their readings, logs and update history',
          'Your sign-in and profile',
        ]}
        phrase={DELETE_ACCOUNT_CONFIRMATION}
        actionLabel="Delete my account"
        busy={deleting}
        error={error}
        onConfirm={handleDelete}
      />
    </>
  )
}
