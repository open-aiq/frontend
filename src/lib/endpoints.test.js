import { describe, expect, it } from 'vitest'

import { ADMIN, PRIVATE, PUBLIC } from './endpoints.js'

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

  it('match the backend admin routes', () => {
    expect(ADMIN.me).toBe('/admin/me')
    expect(ADMIN.users({ query: 'a b', limit: 25, offset: 50 })).toBe(
      '/admin/users?query=a%20b&status=&limit=25&offset=50',
    )
    expect(ADMIN.users({ status: 'suspended', limit: 25 })).toBe(
      '/admin/users?query=&status=suspended&limit=25&offset=0',
    )
    expect(ADMIN.allDevices({ query: 'a b', visibility: 'public', limit: 25 })).toBe(
      '/admin/devices?query=a%20b&visibility=public&limit=25&offset=0',
    )
    expect(ADMIN.deviceLocations('u', 'a')).toBe('/admin/users/u/devices/a/locations')
    expect(ADMIN.user('u')).toBe('/admin/users/u')
    expect(ADMIN.user('../x')).toBe('/admin/users/..%2Fx')
    expect(ADMIN.suspend('u')).toBe('/admin/users/u/suspend')
    expect(ADMIN.unsuspend('u')).toBe('/admin/users/u/unsuspend')
    expect(ADMIN.testNotification('u')).toBe('/admin/users/u/test-notification')
    expect(ADMIN.devices('u')).toBe('/admin/users/u/devices')
    expect(ADMIN.device('u', 'a')).toBe('/admin/users/u/devices/a')
    expect(ADMIN.deviceCurrent('u', 'a')).toBe('/admin/users/u/devices/a/current')
    expect(ADMIN.deviceHistorical('u', 'a', 'daily')).toBe(
      '/admin/users/u/devices/a/historical?timeline=daily',
    )
    expect(ADMIN.deviceLogs('u', 'a')).toBe('/admin/users/u/devices/a/logs?only=&tag=')
    expect(ADMIN.deviceLogFilters('u', 'a')).toBe('/admin/users/u/devices/a/log-filters')
    expect(ADMIN.deviceLogs('u', 'a', { only: 'warn', tag: 'a b', before: 7 })).toBe(
      '/admin/users/u/devices/a/logs?only=warn&tag=a%20b&before=7',
    )
    expect(ADMIN.admins).toBe('/admin/admins')
    expect(ADMIN.admin('a')).toBe('/admin/admins/a')
  })

  it('encode the timeline', () => {
    expect(PRIVATE.deviceHistorical('a', 'a b')).toBe('/devices/a/historical?timeline=a%20b')
  })

  it('are frozen', () => {
    expect(Object.isFrozen(PRIVATE)).toBe(true)
    expect(Object.isFrozen(PUBLIC)).toBe(true)
  })
})
