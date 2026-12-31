// Mock data for `make review`. Shapes match the backend's swagger models
// (device.Device, airquality.CurrentAirQuality, airquality.DataPoint, and the
// public map device). Timestamps are relative to now so charts and "last
// seen" labels look current.

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const iso = (ms) => new Date(ms).toISOString()

// City photos as the backend sends them. Peshawar has none, to show the skyline.
const CITY_PHOTOS = {
  Lahore: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Badshahi_Mosque_front_picture.jpg/960px-Badshahi_Mosque_front_picture.jpg',
    source_url: 'https://commons.wikimedia.org/wiki/File:Badshahi_Mosque_front_picture.jpg',
    author: 'Romero Maia',
    license: 'CC BY-SA 4.0',
    license_url: 'https://creativecommons.org/licenses/by-sa/4.0',
    focus_y: 50,
  },
  Karachi: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Qaid-e-Azam_tomb%2C_Marar-e-Qaid_18.jpg/960px-Qaid-e-Azam_tomb%2C_Marar-e-Qaid_18.jpg',
    source_url: 'https://commons.wikimedia.org/wiki/File:Qaid-e-Azam_tomb,_Marar-e-Qaid_18.jpg',
    author: 'Ghazala Shah',
    license: 'CC BY-SA 4.0',
    license_url: 'https://creativecommons.org/licenses/by-sa/4.0',
    focus_y: 36,
  },
  Islamabad: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Faisal_Mosque%2C_Islamabad%2C_Pakistan.jpg/960px-Faisal_Mosque%2C_Islamabad%2C_Pakistan.jpg',
    source_url: 'https://commons.wikimedia.org/wiki/File:Faisal_Mosque,_Islamabad,_Pakistan.jpg',
    author: 'Ahmad Haq',
    license: 'CC BY-SA 4.0',
    license_url: 'https://creativecommons.org/licenses/by-sa/4.0',
    focus_y: 84,
  },
}

// One device per AQI band, plus one that hasn't reported yet. IDs are UUIDv4,
// as the backend issues them; `key` is a readable handle for review code.
const SEEDS = [
  {
    key: 'garden',
    id: 'a5f5928f-3d13-4c49-a99a-a58dcab35aed',
    name: 'Back garden',
    aqi: 32,
    outdoor: true,
    public: true,
    location: true,
    lat: 31.588,
    lon: 74.3107,
    city: 'Lahore',
    country: 'PK',
  },
  {
    key: 'kitchen',
    id: '4f036a14-7e7c-492c-8191-08606c056c69',
    name: 'Kitchen',
    aqi: 78,
    outdoor: false,
    public: false,
    location: false,
    ota: { status: 'update_available', version: '0.6.2' },
  },
  {
    key: 'balcony',
    id: '492362d9-5987-4448-b5b7-378aad8f581b',
    name: 'Balcony',
    aqi: 128,
    outdoor: true,
    public: true,
    location: true,
    lat: 31.5102,
    lon: 74.3441,
    city: 'Lahore',
    country: 'PK',
  },
  {
    key: 'school',
    id: 'cb9dc2ff-c626-435a-a7ce-315ce657025c',
    name: 'School gate',
    aqi: 172,
    outdoor: true,
    public: true,
    location: true,
    lat: 31.4697,
    lon: 74.2728,
    city: 'Lahore',
    country: 'PK',
  },
  {
    key: 'workshop',
    id: 'a09f71cd-ffcc-46d9-bb0c-3ee02f5b9e74',
    name: 'Workshop',
    aqi: 240,
    outdoor: false,
    public: true,
    location: false,
  },
  {
    key: 'bushfire',
    id: 'c04a0342-3245-4770-b54d-726aee1d7fa1',
    name: 'Ridge lookout',
    aqi: 340,
    outdoor: true,
    public: true,
    location: true,
    lat: 31.4622,
    lon: 74.4086,
    city: 'Lahore',
    country: 'PK',
    offline: true,
  },
  {
    key: 'new',
    id: 'c722c548-62c7-4d8b-807a-2306b38c6ed1',
    name: 'New sensor',
    aqi: null,
    outdoor: false,
    public: false,
    location: false,
  },
]

// Other people's monitors. They're on the public pages, never in your list.
// The two in Karachi share a spot, and Peshawar's only one is indoors.
const COMMUNITY = [
  {
    key: 'rooftop',
    id: '5d3e8b7a-1c4f-4e92-9f60-2b7a4d8c4e44',
    name: 'Margalla rooftop',
    aqi: 74,
    outdoor: true,
    public: true,
    location: true,
    lat: 33.7294,
    lon: 73.0931,
    city: 'Islamabad',
    country: 'PK',
  },
  {
    key: 'library',
    id: '3b0c7d52-6f0e-4d3a-9b51-0f6f2f6d1c11',
    name: 'Library roof',
    aqi: 58,
    outdoor: true,
    public: true,
    location: true,
    lat: 24.8607,
    lon: 67.0011,
    city: 'Karachi',
    country: 'PK',
  },
  {
    key: 'reading-room',
    id: '7e1f4a9c-2b8d-4c6e-8a37-5d9b0c3e2f22',
    name: 'Reading room',
    aqi: 91,
    outdoor: false,
    public: true,
    location: true,
    lat: 24.8607,
    lon: 67.0011,
    city: 'Karachi',
    country: 'PK',
  },
  {
    key: 'studio',
    id: '9a2d6c1b-4e7f-4b05-a6d8-1c8e7f5a3b33',
    name: 'Studio',
    aqi: 41,
    outdoor: false,
    public: true,
    location: true,
    lat: 34.0151,
    lon: 71.5249,
    city: 'Peshawar',
    country: 'PK',
  },
]

const ALL = [...SEEDS, ...COMMUNITY]

// pm25ForAqi roughly inverts the US EPA breakpoints, close enough for review.
function pm25ForAqi(aqi) {
  if (aqi <= 50) return (aqi / 50) * 9
  if (aqi <= 100) return 9 + ((aqi - 50) / 50) * 26.4
  if (aqi <= 150) return 35.5 + ((aqi - 100) / 50) * 20
  if (aqi <= 200) return 55.5 + ((aqi - 150) / 50) * 69.9
  if (aqi <= 300) return 125.5 + ((aqi - 200) / 100) * 99.9
  return 225.5 + ((aqi - 300) / 200) * 99.9
}

// DEVICE_IDS maps each seed's key to its ID, e.g. DEVICE_IDS.garden.
export const DEVICE_IDS = Object.fromEntries(SEEDS.map((seed) => [seed.key, seed.id]))

// An ID no device has, for the not-found states.
export const MISSING_DEVICE_ID = 'f5d8c9b4-5cfb-4910-85da-9c870dfb651f'

export function makeDevices(seeds = SEEDS) {
  const created = Date.now() - 90 * DAY
  return seeds.map((seed, index) => ({
    id: seed.id,
    device_id: `dev_${seed.id.replaceAll('-', '')}`,
    name: seed.name,
    is_public: seed.public,
    is_outdoor: seed.outdoor,
    is_location_public: seed.location,
    firmware_version: index % 3 === 0 ? '0.6.2' : '0.6.1',
    ota: seed.ota ?? null,
    created_at: iso(created + index * DAY),
    updated_at: iso(Date.now() - index * HOUR),
  }))
}

export function isKnownDevice(id) {
  return ALL.some((seed) => seed.id === id)
}

export function isCommunityDevice(id) {
  return COMMUNITY.some((seed) => seed.id === id)
}

export function hasReadings(id) {
  return ALL.find((seed) => seed.id === id)?.aqi != null
}

// How long an offline review monitor has been quiet.
const OFFLINE_FOR = 3 * HOUR + 12 * MINUTE

// seedMetrics is a seed's last real reading.
function seedMetrics(seed) {
  const pm25 = pm25ForAqi(seed.aqi)
  const temperature = seed.outdoor ? 18.4 + (seed.aqi % 7) : 22.1
  return {
    aqi: seed.aqi,
    pm1_0: pm25 * 0.68,
    pm2_5: pm25,
    pm10_0: pm25 * 1.42,
    temperature,
    humidity: seed.outdoor ? 64 : 46,
    heat_index: temperature + 0.6,
  }
}

export function makeCurrent(id, { offline = false } = {}) {
  const seed = ALL.find((item) => item.id === id)
  if (!seed || seed.aqi == null) return null
  const isOffline = offline || seed.offline
  // Silent for over an hour, the backend has nothing to average: it answers
  // with every metric at zero and `sample_count: 0`.
  const metrics = isOffline
    ? { aqi: 0, pm1_0: 0, pm2_5: 0, pm10_0: 0, temperature: 0, humidity: 0, heat_index: 0 }
    : seedMetrics(seed)
  return {
    ...metrics,
    status: isOffline ? 'offline' : 'online',
    last_seen: iso(Date.now() - (isOffline ? OFFLINE_FOR : 2 * MINUTE)),
    sample_count: isOffline ? 0 : 58,
    location: seed.location ? seedLocation(seed) : null,
  }
}

// seedLocation matches the backend's airquality.Location: the newest entry of
// the location log, with who sent it and the time it was taken.
function seedLocation(seed) {
  return { lat: seed.lat, lon: seed.lon, provider: 'app', timestamp: iso(Date.now() - 2 * DAY) }
}

const TIMELINES = {
  daily: { step: HOUR, count: 24, label: (d) => d.toISOString().slice(11, 16) },
  weekly: { step: DAY, count: 7, label: (d) => d.toISOString().slice(5, 10) },
  monthly: { step: DAY, count: 30, label: (d) => d.toISOString().slice(5, 10) },
  yearly: { step: 30 * DAY, count: 12, label: (d) => d.toISOString().slice(0, 7) },
}

// makeHistory returns a gentle wave around the device's AQI, with a short gap
// so the chart's missing-data rendering is visible.
export function makeHistory(id, timeline) {
  const seed = ALL.find((item) => item.id === id)
  const config = TIMELINES[timeline] ?? TIMELINES.daily
  if (!seed || seed.aqi == null) return []
  const end = Math.floor(Date.now() / config.step) * config.step
  const points = []
  for (let i = config.count - 1; i >= 0; i -= 1) {
    if (i === Math.floor(config.count / 3) || i === Math.floor(config.count / 3) + 1) continue
    const start = new Date(end - i * config.step)
    const wave = Math.sin((config.count - i) / 3) * 0.25 + Math.cos(i / 5) * 0.1
    const aqi = Math.max(1, Math.round(seed.aqi * (1 + wave)))
    const pm25 = pm25ForAqi(aqi)
    const temperature = 17 + Math.sin(i / 4) * 5
    points.push({
      timestamp: start.toISOString(),
      label: config.label(start),
      metrics: {
        aqi,
        pm1_0: pm25 * 0.68,
        pm2_5: pm25,
        pm10_0: pm25 * 1.42,
        temperature,
        humidity: 55 + Math.cos(i / 3) * 12,
        heat_index: temperature + 0.5,
      },
    })
  }
  return points
}

export function makePublicDevice(id) {
  const device = makeDevices(ALL).find((item) => item.id === id && item.is_public)
  if (!device) return null
  const { name, is_outdoor, is_public, created_at, updated_at } = device
  return { id, name, is_outdoor, is_public, created_at, updated_at }
}

export function makeMapDevices({ offline = false } = {}) {
  return ALL.filter((seed) => seed.public && seed.location && seed.aqi != null).map((seed) => {
    // The map endpoint keeps a monitor's last complete reading, so an offline
    // one still has real numbers here, unlike its zeroed current reading.
    const isOffline = offline || seed.offline
    const last = seedMetrics(seed)
    return {
      id: seed.id,
      name: seed.name,
      lat: seed.lat,
      lon: seed.lon,
      city: seed.city,
      country: seed.country,
      city_photo: CITY_PHOTOS[seed.city],
      is_outdoor: seed.outdoor,
      status: isOffline ? 'offline' : 'online',
      aqi: last.aqi,
      pm2_5: last.pm2_5,
      temperature: last.temperature,
      measured_at: iso(Date.now() - (isOffline ? OFFLINE_FOR : 2 * MINUTE)),
    }
  })
}

// makeUsers returns the accounts on the admin pages. Sam owns the mock
// monitors; the rest show the other states.
export function makeUsers() {
  const user = (id, first, last, extra = {}) => ({
    id: `user_${id}`,
    email: `${id}@example.com`,
    first_name: first,
    last_name: last,
    image_url: '',
    suspended: false,
    is_admin: false,
    monitor_count: 0,
    created_at: iso(Date.now() - 60 * DAY),
    last_active_at: iso(Date.now() - 3 * HOUR),
    ...extra,
  })
  return [
    user('sam', 'Sam', 'Lee', { monitor_count: SEEDS.length }),
    user('review', 'Riley', 'Review', { email: 'riley@example.com', is_admin: true }),
    user('noor', 'Noor', 'Khan', { suspended: true, last_active_at: iso(Date.now() - 9 * DAY) }),
    user('nameless', '', '', { last_active_at: null }),
  ]
}

export function makeAdmins() {
  return [
    {
      id: '0d3f6a52-8c1e-4f7b-9a64-2e5b7c9d1f01',
      email: 'riley@example.com',
      user_id: 'user_review',
      invited_by: null,
      joined_at: iso(Date.now() - 30 * DAY),
      created_at: iso(Date.now() - 30 * DAY),
    },
    {
      id: '0d3f6a52-8c1e-4f7b-9a64-2e5b7c9d1f02',
      email: 'alex@example.com',
      user_id: null,
      invited_by: 'riley@example.com',
      joined_at: null,
      created_at: iso(Date.now() - DAY),
    },
  ]
}

// makeLocations is a monitor's location log, newest first: set by address,
// sent by the monitor, then only coordinates.
export function makeLocations(id) {
  const seed = ALL.find((item) => item.id === id)
  if (seed?.lat == null) return []
  const entry = (number, days, source, address, shift) => ({
    id: number,
    lat: Number((seed.lat + shift).toFixed(4)),
    lon: Number((seed.lon + shift).toFixed(4)),
    address,
    source,
    taken_at: iso(Date.now() - days * DAY),
    created_at: iso(Date.now() - days * DAY),
  })
  return [
    entry(3, 2, 'app', '1 Example Street', 0),
    entry(2, 20, 'monitor', '22 Sample Road', 0.01),
    entry(1, 80, 'app', null, 0.02),
  ]
}

const LOG_LINES = [
  ['info', 'boot', 'started, reset reason: power on'],
  ['warn', 'wifi', 'reconnect failed: timeout'],
  ['info', 'wifi', 'connected'],
  ['error', 'sensor', 'read failed: checksum mismatch'],
]

// makeLogFilters returns the levels in LOG_LINES, least severe first, and the
// tags from A to Z.
export function makeLogFilters() {
  return {
    levels: ['debug', 'info', 'warn', 'error'].filter((level) =>
      LOG_LINES.some(([used]) => used === level),
    ),
    tags: [...new Set(LOG_LINES.map(([, tag]) => tag))].sort(),
  }
}

// makeLogs returns one page of 20 out of 50 log entries, newest first. `only`
// keeps one level and `tag` one tag.
export function makeLogs({ only = '', tag: onlyTag = '', before = 51 } = {}) {
  const all = Array.from({ length: before - 1 }, (_, index) => before - 1 - index).filter((id) => {
    const [level, tag] = LOG_LINES[id % LOG_LINES.length]
    return (!only || level === only) && (!onlyTag || tag === onlyTag)
  })
  const ids = all.slice(0, 20)
  return {
    logs: ids.map((id) => {
      const [level, tag, message] = LOG_LINES[id % LOG_LINES.length]
      const at = iso(Date.now() - (51 - id) * HOUR)
      return {
        id,
        level,
        tag,
        message,
        uptime_ms: id * 1000,
        boot_count: 3,
        device_ts: at,
        created_at: at,
      }
    }),
    next: all.length > ids.length ? ids.at(-1) : null,
  }
}
