import { useId, useState } from 'react'
import { Trash2, TriangleAlert } from 'lucide-react'

import { ErrorText, Spinner } from '@/components/feedback'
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

// ConfirmDeleteDialog asks before something is deleted for good: it lists what
// goes and only enables the button once `phrase` is typed exactly. While
// `busy`, it can't be closed. `error` shows under the field.
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  items,
  phrase,
  actionLabel,
  busy = false,
  error,
  onConfirm,
}) {
  const [typed, setTyped] = useState('')
  const formId = useId()
  const inputId = useId()
  const errorId = useId()
  const confirmed = typed === phrase

  function handleOpenChange(value) {
    if (busy) return
    onOpenChange(value)
    if (!value) setTyped('')
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (confirmed) onConfirm()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        className="sm:max-w-lg"
        showCloseButton={!busy}
      >
        <DialogHeader>
          <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <TriangleAlert className="size-5" />
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <p className="font-medium text-destructive">Here’s what goes:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <form
          id={formId}
          onSubmit={handleSubmit}
          className="space-y-2"
        >
          <Label
            htmlFor={inputId}
            className="block leading-normal"
          >
            To confirm, type{' '}
            <span className="font-mono font-semibold text-foreground">{phrase}</span> below.
          </Label>
          <Input
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={busy}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
          />
          <ErrorText id={errorId}>{error}</ErrorText>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="destructive"
            disabled={busy || !confirmed}
          >
            <Spinner
              when={busy}
              icon={Trash2}
            />
            {actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
