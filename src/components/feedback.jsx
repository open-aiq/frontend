import { Loader2 } from 'lucide-react'

// Spinner shows a spinning loader while `when` is true, and `icon` (if any)
// the rest of the time, so a button keeps its width while it works.
export function Spinner({ when, icon: Icon }) {
  if (when) return <Loader2 className="size-4 animate-spin" />
  return Icon ? <Icon className="size-4" /> : null
}

// ErrorText is a form's error line. It renders nothing without a message and
// is announced when one appears.
export function ErrorText({ id, children }) {
  if (!children) return null
  return (
    <p
      id={id}
      role="alert"
      className="text-sm text-destructive"
    >
      {children}
    </p>
  )
}
