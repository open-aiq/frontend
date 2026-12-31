import { useMemo, useState } from 'react'
import { ArrowRight, Building2, Map as MapGlyph } from 'lucide-react'
import { Link } from 'react-router-dom'

import { CityBackdrop, CityPicker, PhotoCredits } from '@/components/CityPhoto'
import { Pm25Icon, TemperatureIcon } from '@/components/icons.g'
import { Stat } from '@/components/MonitorCard'
import { PublicMap } from '@/components/PublicMap'
import { AqiTile } from '@/components/readings'
import { ErrorState } from '@/components/states'
import { buttonVariants } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'
import { averageLabel, groupByCity } from '@/lib/map'
import { cn } from '@/lib/utils'

const CITY_KEY = 'aiq-city'

function rememberedCity() {
  try {
    return window.localStorage.getItem(CITY_KEY)
  } catch {
    return null
  }
}

function rememberCity(key) {
  try {
    window.localStorage.setItem(CITY_KEY, key)
  } catch {
    /* private mode: keep it for this page only */
  }
}

const VIEWS = [
  { value: 'city', label: 'City', icon: Building2 },
  { value: 'map', label: 'Map', icon: MapGlyph },
]

function ViewSwitch({ view, onChange }) {
  return (
    <div
      className="flex h-10 rounded-full bg-muted p-1 max-[359px]:w-full pointer-coarse:h-12"
      role="group"
      aria-label="Show as"
    >
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          onClick={() => onChange(value)}
          className={cn(
            'inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            view === value && 'bg-primary font-medium text-primary-foreground shadow-soft',
          )}
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </div>
  )
}

function CityReading({ city, loading }) {
  const summary = city?.summary
  return (
    <div
      className="flex h-full flex-col gap-3"
      aria-busy={loading}
    >
      {loading && <span className="sr-only">Loading the city’s air…</span>}
      <AqiTile
        loading={loading}
        aqi={summary?.aqi}
        caption={loading ? null : averageLabel(summary)}
        className={
          loading ? 'h-auto flex-1' : 'relative isolate flex-1 content-end overflow-hidden'
        }
      >
        {city && (
          <CityBackdrop
            photo={city.photo}
            aqi={summary.aqi}
            fade
          />
        )}
      </AqiTile>
      <div className="grid grid-cols-2 gap-2 min-[360px]:gap-3">
        {[
          { icon: TemperatureIcon, label: 'Temperature', value: summary?.temperature, unit: '°C' },
          { icon: Pm25Icon, label: 'PM2.5', value: summary?.pm2_5, unit: 'µg/m³' },
        ].map(({ value, ...stat }) => (
          <div
            key={stat.label}
            className="rounded-tile border px-1 py-3 min-[360px]:px-3"
          >
            <Stat
              {...stat}
              value={formatNumber(value)}
              loading={loading}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

// CityAir is the public page's lead card: one city's average air, with a
// switch to the same monitors on a map. `map` is what usePublicMapDevices
// returns. It opens on the last city picked here, or the one with the most
// live monitors.
export function CityAir({ map, className }) {
  const cities = useMemo(() => groupByCity(map.devices), [map.devices])
  const [picked, setPicked] = useState(rememberedCity)
  const [view, setView] = useState('city')
  const city = cities.find((item) => item.key === picked) ?? cities[0]
  // With no city to name, the map (or its empty state) is all there is to show.
  const onlyMap = map.state === 'ready' && !city
  const shown = onlyMap ? 'map' : view

  return (
    <section
      className={cn('min-w-0 p-3 surface-raised sm:p-4', className)}
      aria-label="Air in your city"
    >
      <header className="mb-3 flex min-h-12 items-center">
        {city ? (
          <CityPicker
            cities={cities}
            city={city}
            onPick={(key) => {
              setPicked(key)
              rememberCity(key)
            }}
          />
        ) : (
          <h2 className="pl-1 text-lg font-semibold">Community air</h2>
        )}
      </header>
      <div className="h-[390px]">
        {shown === 'map' ? (
          <PublicMap
            {...map}
            city={city?.key}
            compact
            className="h-full rounded-tile"
          />
        ) : map.state === 'error' ? (
          <div className="grid h-full place-items-center">
            <ErrorState
              title="Couldn’t load the city’s air"
              onRetry={map.retry}
              detail={map.error}
            />
          </div>
        ) : (
          <CityReading
            city={city}
            loading={!city}
          />
        )}
      </div>
      <footer className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {!onlyMap && (
          <ViewSwitch
            view={view}
            onChange={setView}
          />
        )}
        <Link
          className={cn(
            buttonVariants({ variant: 'secondary' }),
            'h-10 rounded-full px-4 max-[359px]:w-full pointer-coarse:h-12',
          )}
          to={city ? `/map?city=${encodeURIComponent(city.key)}` : '/map'}
        >
          See full map <ArrowRight />
        </Link>
      </footer>
      <PhotoCredits cities={cities} />
    </section>
  )
}
