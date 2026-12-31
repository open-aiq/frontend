import { useCallback, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ChevronRight,
  Gauge,
  History,
  LockKeyhole,
  MapPin,
  Menu,
  Pencil,
  ScrollText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Users,
  Wind,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

import { AccountMenu } from '@/components/AccountMenu'
import { ErrorText, Spinner } from '@/components/feedback'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Toggles } from '@/components/Toggles'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { errorKind, errorMessage, isAdminOnly } from '@/lib/errors'
import { cn } from '@/lib/utils'

const TOP = {
  label: 'Admin',
  items: [
    { to: '/app/admin', label: 'Users', icon: Users },
    { to: '/app/admin/devices', label: 'Monitors', icon: Gauge },
    { to: '/app/admin/admins', label: 'Admins', icon: ShieldCheck },
  ],
}

const userPath = (userId) => `/app/admin/users/${userId}`
const devicePath = (userId, id) => `${userPath(userId)}/devices/${id}`

// The sidebar menu for one user, and for one of their monitors. The first
// item of each is the page you land on.
export function userMenu(userId, name) {
  const base = userPath(userId)
  return {
    label: name,
    items: [
      { to: base, slug: undefined, label: 'Profile', icon: UserRound },
      { to: `${base}/devices`, slug: 'devices', label: 'Monitors', icon: Gauge },
      { to: `${base}/access`, slug: 'access', label: 'Account access', icon: LockKeyhole },
    ],
  }
}

export function deviceMenu(userId, id, name) {
  const base = devicePath(userId, id)
  return {
    label: name,
    items: [
      { to: base, slug: undefined, label: 'Readings', icon: Activity },
      { to: `${base}/history`, slug: 'history', label: 'History', icon: History },
      { to: `${base}/locations`, slug: 'locations', label: 'Locations', icon: MapPin },
      { to: `${base}/logs`, slug: 'logs', label: 'Logs', icon: ScrollText },
      { to: `${base}/settings`, slug: 'settings', label: 'Settings', icon: SlidersHorizontal },
    ],
  }
}

// AdminPage is the frame of every admin page: the sidebar, the breadcrumb and
// the title. `menu` is the sidebar's one menu: the main one, or that of the user
// or monitor being looked at. `crumbs` is the trail and the way back up; its
// last entry is this page.
export function AdminPage({ title, subtitle, action, crumbs, menu = TOP, children }) {
  return (
    <div className="flex min-h-screen bg-background surface-glow">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-background/90 lg:flex">
        <Link
          to="/app/admin"
          className="flex h-16 shrink-0 items-center gap-3 border-b px-5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="grid size-9 place-items-center rounded-full bg-secondary text-secondary-foreground">
            <Wind className="size-5" />
          </span>
          Open AIQ
        </Link>
        <nav
          aria-label="Admin sections"
          className="flex-1 overflow-y-auto px-3 py-5"
        >
          <p className="truncate px-3 pb-1.5 text-xs font-medium text-muted-foreground">
            {menu.label}
          </p>
          <ul className="space-y-1">
            {menu.items.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      isActive
                        ? 'bg-secondary text-secondary-foreground'
                        : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                    )
                  }
                >
                  <Icon className="size-4 shrink-0" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          to="/app"
          className="flex items-center gap-3 border-t px-6 py-4 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" /> Back to my monitors
        </Link>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
          <div className="flex min-h-16 items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <SmallScreenMenu menu={menu} />
            <Breadcrumb crumbs={crumbs} />
            <AccountMenu />
          </div>
        </header>
        <main className="max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
              {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {action}
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}

// SmallScreenMenu holds the sidebar's links where the sidebar doesn't fit.
function SmallScreenMenu({ menu }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Admin sections"
        title="Admin sections"
        className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden"
      >
        <Menu className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-64 rounded-2xl p-1.5"
      >
        <p className="truncate px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
          {menu.label}
        </p>
        {menu.items.map(({ to, label, icon: Icon }) => (
          <DropdownMenuItem
            key={to}
            render={<Link to={to} />}
          >
            <Icon /> {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem render={<Link to="/app" />}>
          <ArrowLeft /> Back to my monitors
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Breadcrumb({ crumbs }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="min-w-0 flex-1"
    >
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
        {crumbs.map(({ label, to }, index) => (
          <li
            key={index}
            className="flex min-w-0 items-center gap-1.5"
          >
            {index > 0 && (
              <ChevronRight
                aria-hidden
                className="size-3.5 shrink-0 text-muted-foreground"
              />
            )}
            {index === crumbs.length - 1 ? (
              <span
                aria-current="page"
                className="truncate font-medium"
              >
                {label}
              </span>
            ) : (
              <Link
                to={to}
                className="truncate rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// The start of each trail.
export const USERS_CRUMB = { label: 'Users', to: '/app/admin' }
export const userCrumbs = (userId, name) => [USERS_CRUMB, { label: name, to: userPath(userId) }]

export function MissingSection() {
  return (
    <div className="surface-raised">
      <EmptyState title="Couldn’t find that section">Pick one from the menu.</EmptyState>
    </div>
  )
}

// ListControls is the search box and filter above a list. `onSearch` gets the
// trimmed text on submit; picking a filter applies at once.
export function ListControls({ id, label, onSearch, filter }) {
  const [typed, setTyped] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    onSearch(typed.trim())
  }

  return (
    <div className="space-y-3">
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex gap-2"
      >
        <Label
          htmlFor={id}
          className="sr-only"
        >
          {label}
        </Label>
        <Input
          id={id}
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          maxLength={100}
          placeholder={label}
        />
        <Button type="submit">
          <Search className="size-4" /> Search
        </Button>
      </form>
      <Toggles {...filter} />
    </div>
  )
}

export const PAGE_SIZE = 25

// Pager says which rows are showing and moves between pages.
export function Pager({ offset, count, total, onPage }) {
  const last = offset + count
  return (
    <div className="flex items-center justify-between gap-3">
      <p
        role="status"
        className="text-sm text-muted-foreground"
      >
        {offset + 1}–{last} of {total}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={offset === 0}
          onClick={() => onPage(Math.max(0, offset - PAGE_SIZE))}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={last >= total}
          onClick={() => onPage(offset + PAGE_SIZE)}
        >
          Next
        </Button>
      </div>
    </div>
  )
}

export function firmwareLabel(device) {
  return device.firmware_version
    ? `Firmware ${device.firmware_version}`
    : 'Firmware version not reported yet'
}

// SectionCard is one small card, with an Edit button when `onEdit` is given.
export function SectionCard({ title, description, onEdit, children, ...props }) {
  return (
    <Card {...props}>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {onEdit && (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Edit ${title.toLowerCase()}`}
              onClick={onEdit}
            >
              <Pencil className="size-3.5" /> Edit
            </Button>
          )}
        </div>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
    </Card>
  )
}

// Facts lists read-only values as [label, value] pairs.
export function Facts({ items }) {
  return (
    <dl className="divide-y">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0"
        >
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-sm font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

// EditDialog is a form in a dialog. Mount it to open it, so its fields always
// start from the saved values. It closes once `onSubmit` succeeds, and stays
// open with the error when it doesn't.
export function EditDialog({
  title,
  description,
  submitLabel = 'Save changes',
  fallback,
  disabled,
  onSubmit,
  onClose,
  children,
}) {
  const { busy, error, run } = useAction()

  async function handleSubmit(e) {
    e.preventDefault()
    if (disabled || busy) return
    if (await run(onSubmit, fallback)) onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !busy && !open && onClose()}
    >
      <DialogContent>
        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <fieldset
            disabled={busy}
            className="space-y-4"
          >
            {children}
          </fieldset>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || disabled}
            >
              <Spinner when={busy} /> {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function SwitchRow({ id, label, description, ...props }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        {...props}
      />
    </div>
  )
}

// changedFields keeps what differs from the saved values.
export function changedFields(saved, next) {
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => saved[key] !== value))
}

// RequestState shows a request that isn't ready yet: loading, no admin
// access, missing, or failed. It renders `children` once the data is there.
export function RequestState({ request, label, missing, children }) {
  if (request.state === 'ready') return children
  if (request.state === 'loading') {
    return (
      <div className="p-5 surface-raised">
        <LoadingState label={`Loading ${label}`} />
      </div>
    )
  }
  if (isAdminOnly(request.error)) {
    return (
      <div className="surface-raised">
        <EmptyState title="This page is for admins">
          Your account doesn’t have admin access. An Open AIQ admin can invite you.
        </EmptyState>
      </div>
    )
  }
  if (missing && errorKind(request.error) === 'not-found') {
    return (
      <div className="surface-raised">
        <EmptyState title={missing}>
          It may have been removed, or the link is out of date.
        </EmptyState>
      </div>
    )
  }
  return (
    <div className="surface-raised">
      <ErrorState
        title={`Couldn’t load ${label}`}
        onRetry={request.retry}
        detail={request.error?.message}
      />
    </div>
  )
}

// useAction runs one change at a time and keeps its error message. `run`
// answers whether it worked.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = useCallback(async (action, fallback) => {
    setBusy(true)
    setError('')
    try {
      await action()
      return true
    } catch (err) {
      setError(errorMessage(err, fallback))
      return false
    } finally {
      setBusy(false)
    }
  }, [])
  const clearError = useCallback(() => setError(''), [])
  return { busy, error, run, clearError }
}

// userName is what a user is called: their name, then their email.
export function userName(user) {
  return `${user.first_name} ${user.last_name}`.trim() || user.email || 'No name'
}
