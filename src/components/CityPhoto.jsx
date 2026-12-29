import { useState } from 'react'
import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Check } from 'lucide-react'

import { Select, SelectContent, SelectTrigger, SelectValue } from '@/components/ui/select'
import { aqiInfo } from '@/lib/aqi'
import { placeName } from '@/lib/map'
import { cn } from '@/lib/utils'

// Skyline stands in for a city with no photo. It takes the band's text tone.
function Skyline({ className }) {
  return (
    <svg
      viewBox="0 0 320 120"
      preserveAspectRatio="xMidYMax slice"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <g opacity=".22">
        <rect
          x="0"
          y="62"
          width="46"
          height="58"
          rx="5"
        />
        <rect
          x="92"
          y="44"
          width="40"
          height="76"
          rx="5"
        />
        <rect
          x="186"
          y="52"
          width="44"
          height="68"
          rx="5"
        />
        <rect
          x="272"
          y="58"
          width="48"
          height="62"
          rx="5"
        />
      </g>
      <g opacity=".4">
        <rect
          x="30"
          y="80"
          width="54"
          height="40"
          rx="5"
        />
        <path d="M70 120V52a5 5 0 0 1 10 0v68z" />
        <path d="M118 120V90a28 28 0 0 1 56 0v30z" />
        <circle
          cx="146"
          cy="58"
          r="3"
        />
        <path d="M212 120V48a5 5 0 0 1 10 0v72z" />
        <rect
          x="230"
          y="76"
          width="56"
          height="44"
          rx="5"
        />
      </g>
    </svg>
  )
}

// Wikimedia serves each photo in set widths; a small one is enough for a card.
function thumbnail(url) {
  return url.replace('/960px-', '/330px-')
}

// CityBackdrop fills its parent with the city's photo in the air's own color:
// the photo is reduced to light and shade over the AQI band. `fade` keeps it to
// the top and leaves the plain band below, so text there keeps its contrast. Dark
// mode dims the photo, never the band.
export function CityBackdrop({ photo, aqi, small = false, fade = false }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const band = aqiInfo(aqi)
  const url = photo && (small ? thumbnail(photo.url) : photo.url)
  return (
    <div
      className="absolute inset-0 -z-10 isolate"
      style={{ backgroundColor: band.bg, color: band.fg }}
    >
      <div className={cn('relative', fade ? 'h-1/2' : 'h-full')}>
        {url && failedUrl !== url ? (
          <img
            key={url}
            src={url}
            alt=""
            loading="lazy"
            onError={() => setFailedUrl(url)}
            style={{ objectPosition: `50% ${photo.focus_y ?? 50}%` }}
            className="size-full object-cover opacity-85 mix-blend-multiply brightness-140 grayscale dark:opacity-100 dark:brightness-95"
          />
        ) : (
          <Skyline className="size-full" />
        )}
        {fade && (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(to top, ${band.bg}, color-mix(in srgb, ${band.bg} 0%, transparent) 45%)`,
            }}
          />
        )}
      </div>
    </div>
  )
}

// CityWidget is one city in the dropdown, shaped like a small home-screen
// widget: the photo on top, then the name and AQI over the band.
function CityWidget({ city }) {
  const { aqi } = city.summary
  const band = aqiInfo(aqi)
  return (
    <SelectPrimitive.Item
      value={city.key}
      label={city.city}
      className="group relative isolate flex h-32 cursor-pointer flex-col justify-end overflow-hidden rounded-tile p-3 outline-none data-highlighted:ring-2 data-highlighted:ring-ring data-selected:ring-2 data-selected:ring-primary"
      style={{ color: band.fg }}
    >
      <CityBackdrop
        photo={city.photo}
        aqi={aqi}
        small
        fade
      />
      <SelectPrimitive.ItemIndicator className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
        <Check className="size-3" />
      </SelectPrimitive.ItemIndicator>
      <span className="flex items-baseline justify-between gap-2">
        <SelectPrimitive.ItemText className="min-w-0 truncate text-sm font-semibold">
          {city.city}
        </SelectPrimitive.ItemText>
        <span className="text-3xl leading-none font-medium tracking-tight tabular-nums">
          <span className="sr-only">AQI </span>
          {aqi ?? '--'}
        </span>
      </span>
      <span className="mt-0.5 truncate text-xs">{band.short}</span>
    </SelectPrimitive.Item>
  )
}

// CityPicker is the dropdown that chooses a city. Closed, it's the city's name
// beside its photo; open, a grid of small widgets.
export function CityPicker({ cities, city, onPick }) {
  return (
    <Select
      value={city.key}
      onValueChange={onPick}
    >
      <SelectTrigger
        className="max-w-full gap-2.5 rounded-tile border-transparent py-1 pr-3 pl-1 text-lg font-semibold hover:bg-accent/60 data-[size=default]:h-12 dark:bg-transparent"
        aria-label="Choose a city"
      >
        <span className="relative isolate size-10 shrink-0 overflow-hidden rounded-xl">
          <CityBackdrop
            photo={city.photo}
            aqi={city.summary.aqi}
            small
          />
        </span>
        <SelectValue className="min-w-0">
          <span className="truncate">{placeName(city)}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        className="w-[min(21rem,calc(100vw-2rem))] rounded-3xl p-2.5"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {cities.map((item) => (
            <CityWidget
              key={item.key}
              city={item}
            />
          ))}
        </div>
      </SelectContent>
    </Select>
  )
}

function CreditLink({ href, children }) {
  if (!href) return children
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline-offset-2 hover:underline"
    >
      {children}
    </a>
  )
}

// PhotoCredits names each photo's author and licence, which the licences ask
// for, and says the photos were changed.
export function PhotoCredits({ cities }) {
  const credited = cities.filter((city) => city.photo)
  if (!credited.length) return null
  return (
    <details className="mt-3 text-xs text-muted-foreground">
      <summary className="w-fit cursor-pointer rounded px-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        Photo credits
      </summary>
      <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto px-1">
        {credited.map(({ key, city, photo }) => (
          <li key={key}>
            {city}: <CreditLink href={photo.source_url}>{photo.author}</CreditLink>,{' '}
            <CreditLink href={photo.license_url}>{photo.license}</CreditLink>
          </li>
        ))}
        <li>From Wikimedia Commons, cropped and tinted.</li>
      </ul>
    </details>
  )
}
