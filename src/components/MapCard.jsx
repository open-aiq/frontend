import { ArrowRight, X, ZoomIn } from 'lucide-react'
import { Link } from 'react-router-dom'

import { IndoorIcon, OutdoorIcon } from '@/components/icons.g'
import { ReadingRow, StatusLine } from '@/components/MonitorCard'
import { AqiBadge } from '@/components/readings'
import { Button, buttonVariants } from '@/components/ui/button'
import { shortAgo } from '@/lib/format'
import { averageLabel, groupTitle, liveAqi, summarizeDevices } from '@/lib/map'
import { cn } from '@/lib/utils'

// The cards that open from the map, in the style of MonitorCard: one for a
// single monitor, one for a bubble of several. The middle scrolls when the map
// is short, so the title and the action always stay in view.

function CardFrame({ title, icon, status, onClose, footer, children }) {
  return (
    <article className="flex max-h-[inherit] flex-col">
      <header className="flex items-center gap-2 px-4 pt-3 pb-2">
        {icon}
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h3>
        {status}
        <Button
          variant="ghost"
          size="icon-sm"
          className="-mr-2"
          onClick={onClose}
          aria-label="Close"
        >
          <X />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-1">{children}</div>
      {footer && <footer className="px-4 pt-2 pb-4">{footer}</footer>}
    </article>
  )
}

function KindIcon({ outdoor, className }) {
  const Icon = outdoor ? OutdoorIcon : IndoorIcon
  return (
    <Icon
      className={cn('shrink-0 text-sage', className)}
      title={outdoor ? 'Outdoor' : 'Indoor'}
    />
  )
}

export function MapDeviceCard({ device, onClose }) {
  // An offline monitor's last reading may be days old, so it isn't shown as
  // the air now.
  const live = liveAqi(device) != null
  return (
    <CardFrame
      title={device.name}
      icon={
        <KindIcon
          outdoor={device.is_outdoor}
          className="size-5.5"
        />
      }
      status={
        <StatusLine
          online={device.status === 'online'}
          seen={device.measured_at}
        />
      }
      onClose={onClose}
      footer={
        <Link
          className={cn('w-full', buttonVariants({ variant: 'secondary' }))}
          to={`/devices/${device.id}`}
        >
          See readings <ArrowRight />
        </Link>
      }
    >
      <ReadingRow
        aqi={live ? device.aqi : null}
        temperature={live ? device.temperature : null}
        pm25={live ? device.pm2_5 : null}
        className="[--aqi-height:6.5rem]"
      />
    </CardFrame>
  )
}

export function MapBubbleCard({ devices, onPick, onZoom, onClose }) {
  const summary = summarizeDevices(devices)
  return (
    <CardFrame
      title={groupTitle(devices)}
      onClose={onClose}
      footer={
        onZoom && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={onZoom}
          >
            <ZoomIn /> Zoom in
          </Button>
        )
      }
    >
      <ReadingRow
        aqi={summary.aqi}
        temperature={summary.temperature}
        pm25={summary.pm2_5}
        className="[--aqi-height:6.5rem]"
      />
      <p className="mt-2 text-xs text-muted-foreground">{averageLabel(summary)}</p>
      <ul className="mt-2 divide-y divide-border border-t">
        {devices.map((device) => (
          <li key={device.id}>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg px-1 py-2 text-left hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              onClick={() => onPick(device)}
            >
              <AqiBadge
                aqi={liveAqi(device)}
                className="size-9 text-sm"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{device.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {device.is_outdoor ? 'Outdoor' : 'Indoor'} · {device.status} ·{' '}
                  {shortAgo(device.measured_at)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </CardFrame>
  )
}
