import { describe, expect, it } from 'vitest'

import { PRIVATE, PUBLIC } from './endpoints.js'

// The backend's routes (internal/<domain>/routes.go). A change here is a
// contract change: update the backend and the API reference with it.
describe('endpoints', () => {
  it('match the backend routes', () => {
    expect(PRIVATE.devices).toBe('/devices')
    expect(PRIVATE.device('a')).toBe('/devices/a')
    expect(PRIVATE.deviceCurrent('a')).toBe('/devices/a/current')
    expect(PRIVATE.deviceHistorical('a', '24h')).toBe('/devices/a/historical?timeline=24h')
    expect(PRIVATE.account).toBe('/account')
    expect(PUBLIC.device('a')).toBe('/public/devices/a')
    expect(PUBLIC.deviceCurrent('a')).toBe('/public/devices/a/current')
    expect(PUBLIC.deviceHistorical('a', '7d')).toBe('/public/devices/a/historical?timeline=7d')
    expect(PUBLIC.mapDevices).toBe('/public/map/devices')
    expect(PUBLIC.version).toBe('/version')
  })

  it('encode the timeline', () => {
    expect(PRIVATE.deviceHistorical('a', 'a b')).toBe('/devices/a/historical?timeline=a%20b')
  })

  it('are frozen', () => {
    expect(Object.isFrozen(PRIVATE)).toBe(true)
    expect(Object.isFrozen(PUBLIC)).toBe(true)
  })
})
