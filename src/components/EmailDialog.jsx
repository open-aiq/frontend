import { useState } from 'react'
import { Check, Copy, Mail } from 'lucide-react'
import { toast } from 'sonner'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { CONTACT_EMAIL } from '@/config'
import { cn } from '@/lib/utils'

// EmailDialog is a button showing the contact address. It opens a card with the
// address to copy, for anyone without an email app set up, and a button that
// opens the app for everyone else.
export function EmailDialog({ className }) {
  const [copied, setCopied] = useState(false)

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Couldn’t copy the email address')
    }
  }

  return (
    <Dialog>
      <DialogTrigger className={cn(buttonVariants({ size: 'lg' }), className)}>
        <Mail className="size-5" />
        {CONTACT_EMAIL}
      </DialogTrigger>
      <DialogContent
        className="gap-5 p-6 sm:max-w-md sm:p-8"
        closeClassName="pointer-coarse:size-10"
      >
        <div className="flex items-center gap-4 pr-8">
          <Mail
            className="size-12 shrink-0 text-primary"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <DialogTitle className="text-2xl font-semibold">Say hello</DialogTitle>
        </div>
        <DialogDescription className="text-base leading-7">
          Questions, ideas or stuck somewhere? Send an email here:
        </DialogDescription>
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 py-1.5 pr-1.5 pl-3">
          <span className="min-w-0 flex-1 text-base font-medium break-all">{CONTACT_EMAIL}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="pointer-coarse:size-10"
            onClick={copyEmail}
            aria-label={copied ? 'Email address copied' : 'Copy email address'}
            title="Copy email address"
          >
            {copied ? <Check /> : <Copy />}
          </Button>
        </div>
        <a
          className={cn(buttonVariants({ size: 'lg' }), 'h-12 text-base font-semibold')}
          href={`mailto:${CONTACT_EMAIL}`}
        >
          <Mail className="size-5" />
          Open email app
        </a>
      </DialogContent>
    </Dialog>
  )
}
