import { BookOpen, Wind } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { GitHubIcon } from '@/components/GitHubIcon'
import { buttonVariants } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { DOCUMENTATION_URL, ORGANIZATION_URL } from '@/config'
import { appPath } from '@/lib/paths'
import { cn } from '@/lib/utils'

// PublicHeader tops every public page. `controlClassName` adds classes to each
// link and button in it, so one page can resize them without changing the rest.
export function PublicHeader({ overlay = false, controlClassName }) {
  const { pathname } = useLocation()
  const onMapPage = pathname === '/map'

  return (
    <header
      className={cn(
        'relative z-20 border-b bg-background/90 backdrop-blur',
        overlay && 'bg-background/70',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className={cn('flex items-center gap-2 font-semibold tracking-tight', controlClassName)}
        >
          <span className="grid size-9 place-items-center rounded-full bg-secondary text-secondary-foreground">
            <Wind className="size-5" />
          </span>
          Open AIQ
        </Link>
        <nav
          className="flex items-center gap-1"
          aria-label="Public navigation"
        >
          <a
            className={cn(buttonVariants({ variant: 'ghost' }), 'max-sm:hidden', controlClassName)}
            href={DOCUMENTATION_URL}
            target="_blank"
            rel="noreferrer"
            title="Read the Open AIQ documentation"
          >
            <BookOpen /> Docs
          </a>
          <a
            className={cn(buttonVariants({ variant: 'ghost' }), 'max-sm:hidden', controlClassName)}
            href={ORGANIZATION_URL}
            target="_blank"
            rel="noreferrer"
            title="See the code on GitHub"
          >
            <GitHubIcon /> View code
          </a>
          <ThemeToggle className={controlClassName} />
          {onMapPage ? (
            <a
              className={cn(buttonVariants({ variant: 'default' }), controlClassName)}
              href={appPath('/app')}
              target="_blank"
              rel="noreferrer"
            >
              Dashboard
            </a>
          ) : (
            <Link
              className={cn(
                buttonVariants({ variant: overlay ? 'secondary' : 'default' }),
                controlClassName,
              )}
              to="/app"
            >
              Dashboard
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
