export function uniqueMapDevices(devices) {
  const byId = new Map()

  devices.forEach((device) => {
    const current = byId.get(device.id)
    if (!current || readingTime(device) > readingTime(current)) byId.set(device.id, device)
  })

  return [...byId.values()]
}

function readingTime(device) {
  const timestamp = Date.parse(device.measured_at)
  return Number.isNaN(timestamp) ? 0 : timestamp
}

// liveAqi is the AQI to show for a map sensor, or null once it's offline.
// The map endpoint keeps an offline sensor's last reading, which can be
// days old, so showing it as the air right now would mislead.
export function liveAqi(device) {
  return device.status === 'offline' ? null : device.aqi
}

// Map expressions can't hold null, so `live_aqi` is -1 for an offline sensor.
export const NO_LIVE_AQI = -1

// clusterShare is what one monitor adds to its bubble's sums on the map.
// MapLibre builds bubbles from sums, so averageExpression in PublicMap.jsx can
// follow the same rule as summarizeDevices.
function clusterShare(device) {
  const aqi = liveAqi(device)
  const live = aqi == null ? 0 : 1
  const outdoor = device.is_outdoor ? live : 0
  const indoor = live - outdoor
  return {
    outdoor_live: outdoor,
    outdoor_aqi: outdoor ? aqi : 0,
    indoor_live: indoor,
    indoor_aqi: indoor ? aqi : 0,
  }
}

export function devicesToGeoJSON(devices) {
  return {
    type: 'FeatureCollection',
    features: devices.map((device) => ({
      type: 'Feature',
      id: device.id,
      geometry: { type: 'Point', coordinates: [device.lon, device.lat] },
      properties: {
        ...device,
        live_aqi: liveAqi(device) ?? NO_LIVE_AQI,
        ...clusterShare(device),
      },
    })),
  }
}

export function filterMapDevices(devices, { query = '', placement = 'all', status = 'all' }) {
  const normalizedQuery = query.trim().toLowerCase()
  return devices.filter((device) => {
    const matchesQuery = [device.name, device.city].some((text) =>
      text?.toLowerCase().includes(normalizedQuery),
    )
    const matchesPlacement = placement === 'all' || (placement === 'outdoor') === device.is_outdoor
    return matchesQuery && matchesPlacement && (status === 'all' || status === device.status)
  })
}

const mean = (items, field) => items.reduce((total, item) => total + item[field], 0) / items.length

// summarizeDevices is the average air across a group of monitors. Only live
// ones count, and outdoor ones speak for the group when there are any: a
// kitchen isn't the city's air. `placement` says which kind was averaged, or
// null when nothing is live; the readings are null then too.
export function summarizeDevices(devices) {
  const live = devices.filter((device) => liveAqi(device) != null)
  const outdoor = live.filter((device) => device.is_outdoor)
  const used = outdoor.length ? outdoor : live
  if (!used.length) {
    return { used: 0, placement: null, aqi: null, pm2_5: null, temperature: null }
  }
  const aqis = used.map((device) => device.aqi)
  return {
    used: used.length,
    placement: outdoor.length ? 'outdoor' : 'indoor',
    aqi: Math.round(mean(used, 'aqi')),
    pm2_5: mean(used, 'pm2_5'),
    temperature: mean(used, 'temperature'),
    min: Math.min(...aqis),
    max: Math.max(...aqis),
  }
}

// averageLabel says what an average stands on, with the range beside it so a
// bad spot can't hide: "Average of 3 live outdoor monitors · AQI 32–172".
export function averageLabel({ used, placement, min, max }) {
  if (!used) return 'No live outdoor monitor right now'
  if (used === 1) return `From 1 live ${placement} monitor`
  const range = min === max ? '' : ` · AQI ${min}–${max}`
  return `Average of ${used} live ${placement} monitors${range}`
}

// cityKey names a city in the URL and in storage, e.g. "Sydney,AU". The
// country tells it from Sydney in Canada. Null when no city is near.
export function cityKey(device) {
  return device.city ? `${device.city},${device.country}` : null
}

// placeName is a city with its country spelled out: "Sydney, Australia".
export function placeName({ city, country }) {
  let name = country
  try {
    name = new Intl.DisplayNames(undefined, { type: 'region' }).of(country)
  } catch {
    /* an unknown code: show it as it is */
  }
  return name ? `${city}, ${name}` : city
}

// groupTitle names a bubble: "Sydney · 3 monitors" when they share a city.
export function groupTitle(devices) {
  const count = `${devices.length} monitor${devices.length === 1 ? '' : 's'}`
  const keys = new Set(devices.map(cityKey))
  return keys.size === 1 && devices[0].city ? `${devices[0].city} · ${count}` : count
}

// groupByCity lists the cities with monitors, most live outdoor ones first.
// Only outdoor monitors feed a city's summary, so a city with none has no AQI.
export function groupByCity(devices) {
  const cities = new Map()
  devices.forEach((device) => {
    const key = cityKey(device)
    if (!key) return
    if (!cities.has(key)) {
      cities.set(key, {
        key,
        city: device.city,
        country: device.country,
        photo: device.city_photo ?? null,
        devices: [],
      })
    }
    cities.get(key).devices.push(device)
  })
  return [...cities.values()]
    .map((city) => ({
      ...city,
      summary: summarizeDevices(city.devices.filter((device) => device.is_outdoor)),
    }))
    .sort(
      (a, b) =>
        b.summary.used - a.summary.used ||
        b.devices.length - a.devices.length ||
        a.city.localeCompare(b.city),
    )
}

// nextMapState is what the map shows after a fetch settles. `result` is
// `{ devices }` on success or `{ error }` on failure. A failed background
// refresh keeps the last good sensors on the map and stays quiet; only a
// failed first load (or retry) shows the error.
export function nextMapState(prev, result, background = false) {
  if (result.error == null) {
    return { devices: uniqueMapDevices(result.devices), state: 'ready', error: null }
  }
  if (background) return prev
  return { devices: [], state: 'error', error: result.error }
}
