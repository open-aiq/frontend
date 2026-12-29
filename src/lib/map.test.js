import { describe, expect, it } from 'vitest'

import {
  averageLabel,
  devicesToGeoJSON,
  filterMapDevices,
  groupByCity,
  groupTitle,
  liveAqi,
  NO_LIVE_AQI,
  nextMapState,
  placeName,
  summarizeDevices,
  uniqueMapDevices,
} from '@/lib/map'

const devices = [
  {
    id: 'one',
    name: 'Karachi Central',
    lat: 24.86,
    lon: 67.01,
    is_outdoor: true,
    status: 'online',
    aqi: 80,
  },
  {
    id: 'two',
    name: 'Studio',
    lat: 31.52,
    lon: 74.35,
    is_outdoor: false,
    status: 'offline',
    aqi: 120,
  },
]

describe('devicesToGeoJSON', () => {
  it('uses longitude-latitude GeoJSON order and retains marker properties', () => {
    const data = devicesToGeoJSON(devices)
    expect(data.type).toBe('FeatureCollection')
    expect(data.features[0]).toMatchObject({
      id: 'one',
      geometry: { coordinates: [67.01, 24.86] },
      properties: { aqi: 80, live_aqi: 80 },
    })
  })

  it('gives an offline sensor no live AQI, keeping its last one', () => {
    const offline = devicesToGeoJSON(devices).features[1].properties
    expect(offline).toMatchObject({ aqi: 120, live_aqi: NO_LIVE_AQI })
  })
})

describe('liveAqi', () => {
  it('is the AQI while online and null once offline', () => {
    expect(liveAqi(devices[0])).toBe(80)
    expect(liveAqi(devices[1])).toBeNull()
    expect(liveAqi({ ...devices[0], aqi: 0 })).toBe(0)
  })
})

describe('uniqueMapDevices', () => {
  it('keeps only the newest reading for each device', () => {
    const duplicate = {
      ...devices[0],
      aqi: 140,
      measured_at: '2026-01-02T00:00:00Z',
    }
    const older = {
      ...devices[0],
      aqi: 35,
      measured_at: '2026-01-01T00:00:00Z',
    }

    expect(uniqueMapDevices([older, devices[1], duplicate])).toEqual([duplicate, devices[1]])
  })
})

describe('filterMapDevices', () => {
  it('combines name, placement, and status filters', () => {
    expect(
      filterMapDevices(devices, { query: 'studio', placement: 'indoor', status: 'offline' }).map(
        (device) => device.id,
      ),
    ).toEqual(['two'])
    expect(
      filterMapDevices(devices, { query: '', placement: 'outdoor', status: 'offline' }),
    ).toEqual([])
  })
})

describe('nextMapState', () => {
  const shown = { devices, state: 'ready', error: null }

  it('shows the fetched sensors and clears an earlier error', () => {
    const failed = { devices: [], state: 'error', error: 'Failed to fetch' }
    expect(nextMapState(failed, { devices }, false)).toEqual(shown)
  })

  it('keeps the last good sensors when a background refresh fails', () => {
    expect(nextMapState(shown, { error: 'Failed to fetch' }, true)).toBe(shown)
  })

  it('shows the error when the first load or a retry fails', () => {
    expect(nextMapState(shown, { error: 'Failed to fetch' }, false)).toEqual({
      devices: [],
      state: 'error',
      error: 'Failed to fetch',
    })
  })
})

const monitor = (id, aqi, extra = {}) => ({
  id,
  name: id,
  aqi,
  pm2_5: aqi / 4,
  temperature: 20,
  is_outdoor: true,
  status: 'online',
  city: 'Sydney',
  country: 'AU',
  ...extra,
})
const indoor = { is_outdoor: false }
const offline = { status: 'offline' }

describe('summarizeDevices', () => {
  it('averages live outdoor monitors and keeps the range', () => {
    const group = [monitor('a', 32), monitor('b', 172), monitor('c', 300, offline)]
    expect(summarizeDevices(group)).toMatchObject({
      used: 2,
      placement: 'outdoor',
      aqi: 102,
      pm2_5: 25.5,
      min: 32,
      max: 172,
    })
  })

  it('leaves indoor monitors out when an outdoor one is live', () => {
    expect(summarizeDevices([monitor('a', 40), monitor('b', 200, indoor)]).aqi).toBe(40)
  })

  it('falls back to indoor monitors, and says so', () => {
    const group = [monitor('a', 40, offline), monitor('b', 60, indoor), monitor('c', 80, indoor)]
    expect(summarizeDevices(group)).toMatchObject({ used: 2, placement: 'indoor', aqi: 70 })
  })

  it('has no reading when everything is offline', () => {
    expect(summarizeDevices([monitor('a', 40, offline)])).toMatchObject({ used: 0, aqi: null })
    expect(summarizeDevices([])).toMatchObject({ used: 0, aqi: null })
  })

  it('counts a real 0 AQI', () => {
    expect(summarizeDevices([monitor('a', 0), monitor('b', 10)]).aqi).toBe(5)
  })
})

describe('bubble sums', () => {
  // MapLibre adds these up per bubble; the average must match summarizeDevices.
  it.each([
    ['mixed', [monitor('a', 32), monitor('b', 172), monitor('c', 90, indoor)]],
    ['indoor only', [monitor('a', 61, indoor), monitor('b', 80, indoor)]],
    ['one offline', [monitor('a', 32), monitor('b', 300, offline)]],
  ])('give the same average: %s', (_name, group) => {
    const total = (field) =>
      devicesToGeoJSON(group).features.reduce((sum, item) => sum + item.properties[field], 0)
    const kind = total('outdoor_live') ? 'outdoor' : 'indoor'
    expect(Math.round(total(`${kind}_aqi`) / total(`${kind}_live`))).toBe(
      summarizeDevices(group).aqi,
    )
  })
})

describe('averageLabel', () => {
  it('says what the average stands on', () => {
    expect(averageLabel(summarizeDevices([monitor('a', 32), monitor('b', 172)]))).toBe(
      'Average of 2 live outdoor monitors · AQI 32–172',
    )
    expect(averageLabel(summarizeDevices([monitor('a', 32)]))).toBe('From 1 live outdoor monitor')
    expect(averageLabel(summarizeDevices([]))).toBe('No live outdoor monitor right now')
  })
})

describe('groupByCity', () => {
  it('puts the city with the most live outdoor monitors first', () => {
    const hobart = { city: 'Hobart' }
    const cities = groupByCity([
      monitor('a', 40, { ...hobart, ...indoor }),
      monitor('b', 50, { ...hobart, ...offline }),
      monitor('c', 60),
      monitor('d', 70, { city: undefined, country: undefined }),
    ])
    expect(cities.map((city) => city.key)).toEqual(['Sydney,AU', 'Hobart,AU'])
    expect(cities[1].summary.aqi).toBeNull()
  })

  it('keeps cities with the same name apart by country', () => {
    expect(groupByCity([monitor('a', 40), monitor('b', 50, { country: 'CA' })])).toHaveLength(2)
  })
})

describe('names', () => {
  it('names a bubble by its city only when they share one', () => {
    expect(groupTitle([monitor('a', 1), monitor('b', 2)])).toBe('Sydney · 2 monitors')
    expect(groupTitle([monitor('a', 1), monitor('b', 2, { city: 'Hobart' })])).toBe('2 monitors')
  })

  it('spells out the country', () => {
    expect(placeName({ city: 'Sydney', country: 'AU' })).toBe('Sydney, Australia')
  })
})

describe('filterMapDevices by city', () => {
  it('finds monitors by city name', () => {
    const list = [monitor('a', 40), monitor('b', 50, { city: 'Hobart' })]
    expect(filterMapDevices(list, { query: 'hob' }).map((device) => device.id)).toEqual(['b'])
  })
})
