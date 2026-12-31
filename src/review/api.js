// Review-mode stand-in for src/lib/api.js. vite.config.js aliases `@/lib/api`
// to this file only under `--mode review`, so production builds never see it.
// It exports the same functions, answers from fixtures, and follows the
// active scenario (see scenario.js).
import { useMemo } from 'react'

// A relative import reaches the real module; the exact-match alias only
// rewrites `@/lib/api`.
import { ApiError, apiErrorFromBody } from '../lib/api.js'
import { PROBLEM } from '../lib/errors.js'
import {
  hasReadings,
  isCommunityDevice,
  isKnownDevice,
  makeCurrent,
  makeDevices,
  makeHistory,
  makeMapDevices,
  makePublicDevice,
  makeAdmins,
  makeLocations,
  makeLogFilters,
  makeLogs,
  makeUsers,
} from './fixtures.js'
import { getScenario } from './scenario.js'

export { ApiError, apiErrorFromBody }

const LATENCY_MS = 400
const scenario = getScenario()

// In-memory devices so renames, toggles and deletes stick until a reload.
let devices = scenario === 'empty' ? [] : makeDevices()

// The same problems the backend sends (backend/internal/platform/problem).
const deviceNotFound = () =>
  apiErrorFromBody(404, {
    type: PROBLEM.notFound,
    title: 'Resource not found',
    status: 404,
    detail: 'Device not found.',
  })

const noReadings = () =>
  apiErrorFromBody(404, {
    type: PROBLEM.noReadings,
    title: 'No readings available',
    status: 404,
    detail: 'No readings received yet.',
  })

const invalidId = () =>
  apiErrorFromBody(422, {
    type: PROBLEM.validation,
    title: 'Request validation failed',
    status: 422,
    detail: 'One or more path parameters are invalid.',
    errors: [{ in: 'path', name: 'id', code: 'format', detail: 'id must be a UUIDv4' }],
  })

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// checkId rejects an ID the way the backend does before it looks anything up.
function checkId(id) {
  if (!UUID_V4.test(id)) throw invalidId()
}

function respond(produce) {
  if (scenario === 'loading') return new Promise(() => {})
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (scenario === 'error') {
        reject(
          apiErrorFromBody(500, {
            type: PROBLEM.internal,
            title: 'Internal server error',
            status: 500,
            detail: 'Review mode: simulated server error.',
          }),
        )
        return
      }
      try {
        resolve(produce())
      } catch (err) {
        reject(err)
      }
    }, LATENCY_MS)
  })
}

// The name rule the backend checks (device.UpdateDeviceRequest: max=100).
// Naming a monitor "422" in review mode shows the same error on demand.
function checkName(name) {
  if (name == null) return
  const trimmed = name.trim()
  if (trimmed !== '422' && [...trimmed].length <= 100) return
  throw apiErrorFromBody(422, {
    type: PROBLEM.validation,
    title: 'Request validation failed',
    status: 422,
    detail: 'One or more fields are invalid.',
    errors: [
      { in: 'body', name: 'name', code: 'max', detail: 'name must be at most 100 characters' },
    ],
  })
}

// Your own monitors go away once deleted; other people's stay.
function isReachable(id) {
  return isCommunityDevice(id) || (isKnownDevice(id) && devices.some((device) => device.id === id))
}

function current(id) {
  checkId(id)
  if (!isReachable(id)) throw deviceNotFound()
  if (scenario === 'no-data' || !hasReadings(id)) throw noReadings()
  return makeCurrent(id, { offline: scenario === 'offline' })
}

function history(id, timeline) {
  checkId(id)
  if (!isReachable(id)) throw deviceNotFound()
  if (scenario === 'no-data') return []
  return makeHistory(id, timeline)
}

// The admin panel's calls, over one user (Sam) who owns the mock monitors.
let users = makeUsers()
let admins = makeAdmins()
let userDevices = makeDevices()

const problem = (status, type, title, detail) =>
  apiErrorFromBody(status, { type, title, status, detail })

function asAdmin(produce) {
  return respond(() => {
    if (scenario === 'not-admin') {
      throw problem(
        403,
        PROBLEM.adminOnly,
        'Admin access required',
        'This action is only available to Open AIQ admins.',
      )
    }
    return produce()
  })
}

function findUser(userId) {
  const user = users.find((item) => item.id === userId)
  if (!user) throw problem(404, PROBLEM.notFound, 'Resource not found', 'User not found.')
  return user
}

function changeUser(userId, patch) {
  Object.assign(findUser(userId), patch)
  return { ...findUser(userId) }
}

function findUserDevice(userId, id) {
  const device = findUser(userId).monitor_count > 0 && userDevices.find((item) => item.id === id)
  if (!device) throw deviceNotFound()
  return device
}

function adminApi() {
  return {
    getAdminMe: () => asAdmin(() => ({ user_id: 'user_review' })),
    adminListUsers: ({ query, status, limit, offset }) =>
      asAdmin(() => {
        const needle = query.toLowerCase()
        const found =
          scenario === 'empty'
            ? []
            : users.filter(
                (user) =>
                  (!status || user.suspended === (status === 'suspended')) &&
                  `${user.first_name} ${user.last_name} ${user.email}`
                    .toLowerCase()
                    .includes(needle),
              )
        return { users: found.slice(offset, offset + limit), total: found.length }
      }),
    adminListAllDevices: ({ query, visibility, limit, offset }) =>
      asAdmin(() => {
        const needle = query.toLowerCase()
        const { id, email, first_name, last_name } = users.find((user) => user.monitor_count > 0)
        const all = userDevices.map((device, index) => ({
          ...device,
          // The last one is from before accounts existed.
          owner: index === userDevices.length - 1 ? null : { id, email, first_name, last_name },
        }))
        const found =
          scenario === 'empty'
            ? []
            : all.filter(
                (device) =>
                  (!visibility || device.is_public === (visibility === 'public')) &&
                  `${device.name} ${device.device_id}`.toLowerCase().includes(needle),
              )
        return { devices: found.slice(offset, offset + limit), total: found.length }
      }),
    adminGetUser: (userId) => asAdmin(() => ({ ...findUser(userId) })),
    adminUpdateUser: (userId, patch) => asAdmin(() => changeUser(userId, patch)),
    adminDeleteUser: (userId) =>
      asAdmin(() => {
        findUser(userId)
        users = users.filter((user) => user.id !== userId)
        return null
      }),
    adminSuspendUser: (userId) => asAdmin(() => changeUser(userId, { suspended: true })),
    adminUnsuspendUser: (userId) => asAdmin(() => changeUser(userId, { suspended: false })),
    // Only people with a monitor have the app here.
    adminTestNotification: (userId) =>
      asAdmin(() => {
        const installs = findUser(userId).monitor_count > 0 ? 1 : 0
        return { enabled: true, installs, accepted: installs }
      }),
    adminListDevices: (userId) =>
      asAdmin(() => (findUser(userId).monitor_count > 0 ? [...userDevices] : [])),
    adminUpdateDevice: (userId, id, patch) =>
      asAdmin(() => {
        checkName(patch.name)
        const updated = {
          ...findUserDevice(userId, id),
          ...patch,
          updated_at: new Date().toISOString(),
        }
        userDevices = userDevices.map((device) => (device.id === id ? updated : device))
        return updated
      }),
    adminDeleteDevice: (userId, id) =>
      asAdmin(() => {
        findUserDevice(userId, id)
        userDevices = userDevices.filter((device) => device.id !== id)
        return null
      }),
    adminDeviceCurrent: (userId, id) =>
      asAdmin(() => {
        findUserDevice(userId, id)
        if (scenario === 'no-data' || !hasReadings(id)) throw noReadings()
        // The backend leaves the location to adminDeviceLocations.
        return { ...makeCurrent(id, { offline: scenario === 'offline' }), location: undefined }
      }),
    adminDeviceHistorical: (userId, id, timeline) =>
      asAdmin(() => {
        findUserDevice(userId, id)
        return scenario === 'no-data' ? [] : makeHistory(id, timeline)
      }),
    adminDeviceLocations: (userId, id) =>
      asAdmin(() => {
        findUserDevice(userId, id)
        return scenario === 'no-data' ? [] : makeLocations(id)
      }),
    adminDeviceLogFilters: (userId, id) =>
      asAdmin(() => {
        findUserDevice(userId, id)
        return scenario === 'no-data' ? { levels: [], tags: [] } : makeLogFilters()
      }),
    adminDeviceLogs: (userId, id, page) =>
      asAdmin(() => {
        findUserDevice(userId, id)
        return scenario === 'no-data' ? { logs: [], next: null } : makeLogs(page)
      }),
    adminListAdmins: () => asAdmin(() => [...admins]),
    adminInviteAdmin: (email) =>
      asAdmin(() => {
        const address = email.toLowerCase()
        if (admins.some((admin) => admin.email === address)) {
          throw problem(
            409,
            PROBLEM.conflict,
            'Conflict',
            'This person is already an admin or has an open invitation.',
          )
        }
        const invited = {
          id: crypto.randomUUID(),
          email: address,
          user_id: null,
          invited_by: 'riley@example.com',
          joined_at: null,
          created_at: new Date().toISOString(),
        }
        admins = [...admins, invited]
        return invited
      }),
    adminRemoveAdmin: (id) =>
      asAdmin(() => {
        const others = admins.filter((admin) => admin.id !== id)
        if (!others.some((admin) => admin.joined_at)) {
          throw problem(
            409,
            PROBLEM.conflict,
            'Conflict',
            'The last admin can’t be removed. Invite another one first, and have them sign in.',
          )
        }
        admins = others
        return null
      }),
  }
}

export function useApi() {
  return useMemo(
    () => ({
      listDevices: () => respond(() => devices.map((device) => ({ ...device }))),
      updateDevice: (id, patch) =>
        respond(() => {
          checkId(id)
          const index = devices.findIndex((device) => device.id === id)
          if (index < 0) throw deviceNotFound()
          checkName(patch.name)
          devices[index] = { ...devices[index], ...patch, updated_at: new Date().toISOString() }
          return { ...devices[index] }
        }),
      deleteDevice: (id) =>
        respond(() => {
          checkId(id)
          if (!devices.some((device) => device.id === id)) throw deviceNotFound()
          devices = devices.filter((device) => device.id !== id)
          return null
        }),
      ...adminApi(),
      deleteAccount: () =>
        respond(() => {
          devices = []
          return null
        }),
      getDeviceCurrent: (id) => respond(() => current(id)),
      getDeviceHistorical: (id, timeline) => respond(() => history(id, timeline)),
    }),
    [],
  )
}

export function getPublicDevice(id) {
  return respond(() => {
    checkId(id)
    const device = scenario === 'empty' ? null : makePublicDevice(id)
    if (!device) throw deviceNotFound()
    return device
  })
}

export function getPublicDeviceCurrent(id) {
  return respond(() => current(id))
}

export function getPublicDeviceHistorical(id, timeline) {
  return respond(() => history(id, timeline))
}

export function getBackendVersion() {
  return respond(() => 'v0.0.0-review')
}

export function listPublicMapDevices() {
  return respond(() =>
    scenario === 'empty' || scenario === 'no-data'
      ? []
      : makeMapDevices({ offline: scenario === 'offline' }),
  )
}
