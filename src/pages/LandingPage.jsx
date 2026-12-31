import { ArrowRight, BookOpen, Database, ToggleRight } from 'lucide-react'

import { CityAir } from '@/components/CityAir'
import { DeveloperIllustration } from '@/components/DeveloperIllustration'
import { EmailDialog } from '@/components/EmailDialog'
import { PublicHeader } from '@/components/PublicHeader'
import { GitHubIcon } from '@/components/GitHubIcon'
import { MonitorIllustration } from '@/components/MonitorIllustration'
import { OpenPartCard } from '@/components/OpenPartCard'
import { OpenSourceIcon } from '@/components/OpenSourceIcon'
import { buttonVariants } from '@/components/ui/button'
import { CONTACT_EMAIL, DOCUMENTATION_URL, ORGANIZATION_URL } from '@/config'
import { usePublicMapDevices } from '@/hooks/usePublicMapDevices'
import { cn } from '@/lib/utils'

const OPEN_PARTS = [
  {
    icon: (
      <MonitorIllustration
        className="w-20"
        animated={false}
      />
    ),
    title: 'Deploy sensor',
    points: [
      {
        text: 'Buy a ready-made sensor.',
        detail: (
          <>
            Rather not build one? Email{' '}
            <a
              className="text-foreground underline underline-offset-3"
              href={`mailto:${CONTACT_EMAIL}`}
            >
              {CONTACT_EMAIL}
            </a>{' '}
            to ask about a ready-made sensor.
          </>
        ),
      },
      {
        text: 'Or build your own.',
        detail:
          'The board files, parts lists and firmware are all published. The sensor pairs an ESP32-S3 board with a PMS5003 for particles and an SHT30 for temperature and humidity. Solder the parts, flash it once over USB, then pair it from the mobile app. The app isn’t in the stores yet, so for now you build that from source too.',
      },
    ],
  },
  {
    icon: (
      <Database
        className="size-16"
        strokeWidth={1.5}
      />
    ),
    title: 'Share data',
    points: [
      {
        text: 'Anyone can see the data you make public.',
        detail:
          'Once a sensor is public, anyone can open its page and see its readings, with no sign-in. It joins the community map only if you share its exact location too, which is a separate setting.',
      },
      {
        text: 'Researchers can get its history.',
        detail:
          'Past readings from a public sensor are open as well. Its page shows them as a chart, and the public API returns them as data for research, with no sign-in. There’s no download button yet.',
      },
    ],
  },
  {
    icon: <OpenSourceIcon className="size-16" />,
    title: 'Contribute',
    lead: 'Everything is open source so that you can:',
    points: [
      {
        text: 'Improve the code.',
        detail:
          'The hardware, firmware, backend, dashboard, app and docs each have their own repository on GitHub. Fix a bug, add a feature or improve a guide, then open a pull request. The contributing guide in the docs covers the setup for each one.',
      },
      {
        text: 'Review it and keep oversight.',
        detail:
          'You can read exactly how the air is measured, and how readings are sent, stored and shown. So you can check the numbers, question a decision or report a problem, instead of taking the system on trust.',
      },
      {
        text: 'Host it yourself.',
        detail:
          'Run the backend, its PostgreSQL database and the dashboard on your own server, and the readings stay with you. Sign-in uses Clerk, so you’ll need your own Clerk account. The contributing guide shows how to build and run each part.',
      },
    ],
  },
  {
    icon: (
      <ToggleRight
        className="size-16"
        strokeWidth={1.5}
      />
    ),
    title: 'Data control',
    points: [
      {
        text: 'Keep your data private, or make it public.',
        detail:
          'Every new sensor starts private. You can make its readings public, and switch back whenever you like. Sharing the exact location is a separate choice, and a sensor’s address never shows on public pages. Going private stops future sharing, but it can’t recall copies other people already have.',
      },
      {
        text: 'Mark each sensor as indoor or outdoor.',
        detail:
          'The label tells people which air a reading describes. A city’s average comes from its outdoor sensors, because a kitchen isn’t the city’s air. You can change the label at any time in the sensor’s settings.',
      },
    ],
  },
]

const STACK_BUTTON = 'h-14 px-6 text-base font-semibold'

export function LandingPage() {
  const map = usePublicMapDevices()
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader controlClassName="pointer-coarse:h-10 pointer-coarse:min-w-10" />
      <main>
        <section className="relative overflow-hidden border-b surface-glow">
          <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-16 md:py-24 lg:grid-cols-[.75fr_1.25fr] lg:items-center lg:px-8">
            <div>
              <h1 className="text-5xl leading-[1] font-semibold tracking-[-.04em] sm:text-7xl lg:text-6xl xl:text-7xl">
                See the air we breathe as a community.
              </h1>
            </div>
            <CityAir map={map} />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
          <h2 className="text-4xl leading-none font-semibold tracking-[-.04em] sm:text-6xl xl:text-7xl">
            End-To-End
            <br />
            Open Source
          </h2>
          <div className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-2">
            {OPEN_PARTS.map((part) => (
              <OpenPartCard
                key={part.title}
                {...part}
              />
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:py-20 lg:px-8">
          <div className="px-6 py-8 sm:py-12 surface-raised surface-glow sm:px-10 lg:grid lg:grid-cols-2 lg:items-center lg:gap-8">
            <h2 className="text-4xl leading-none lg:justify-self-center font-semibold tracking-[-.04em] sm:text-6xl xl:text-7xl">
              <span className="block">Get involved</span>{' '}
              <span className="flex items-end gap-2 sm:gap-4">
                as a
                <DeveloperIllustration className="-mt-2 -mb-1 w-32 shrink-0 sm:-mt-3 sm:-mb-5 sm:w-64 xl:w-72" />
              </span>{' '}
              <span className="relative flex items-center gap-3 sm:gap-5">
                contributor
                <ArrowRight
                  className="size-9 shrink-0 text-primary max-lg:rotate-90 sm:size-14"
                  aria-hidden="true"
                />
              </span>
            </h2>
            <div className="mt-8 flex flex-col gap-3 lg:mt-0 lg:w-80 lg:justify-self-center">
              <EmailDialog className={STACK_BUTTON} />
              <a
                className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), STACK_BUTTON)}
                href={DOCUMENTATION_URL}
                target="_blank"
                rel="noreferrer"
                title="Read the Open AIQ documentation"
              >
                <BookOpen className="size-5" />
                Read Docs
              </a>
              <a
                className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), STACK_BUTTON)}
                href={ORGANIZATION_URL}
                target="_blank"
                rel="noreferrer"
                title="See the code on GitHub"
              >
                <GitHubIcon className="size-5" />
                View Code
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t px-4 py-8 text-center text-balance text-sm text-muted-foreground">
        Open AIQ · Open hardware, open software, community data
      </footer>
    </div>
  )
}
