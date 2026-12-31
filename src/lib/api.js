import { useAuth } from '@clerk/react'
import { useMemo } from 'react'

import { ADMIN, PRIVATE, PUBLIC } from './endpoints.js'

// Set per build in .env.production; there's no local-backend fallback.
const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(status, body = {}) {
    const message = body.detail || body.title || `Request failed (${status})`
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.type = body.type ?? null
    this.title = body.title ?? null
    this.detail = body.detail ?? null
    this.instance = body.instance ?? null
    this.errors = Array.isArray(body.errors) ? body.errors : []
  }

  fieldError(location, name) {
    return this.errors.find((item) => item.in === location && item.name === name) ?? null
  }
}

export function apiErrorFromBody(status, body) {
  return new ApiError(status, body && typeof body === 'object' ? body : {})
}

async function request(path, options = {}, getToken) {
  if (!BASE_URL) throw new Error('Missing VITE_API_URL')
  const token = getToken ? await getToken() : null
  const headers = { ...options.headers }
  // Avoid preflighting body-less GET requests. Only advertise JSON when a
  // request actually sends a JSON body.
  if (options.body != null && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  if (!res.ok) {
    let body = null
    try {
      body = await res.json()
    } catch {
      /* keep fallback */
    }
    throw apiErrorFromBody(res.status, body)
  }
  if (res.status === 204) return null
  return res.json()
}

// adminApi is the admin panel's calls. `send(path, method, body)` makes one.
function adminApi(send) {
  return {
    getAdminMe: async () => (await send(ADMIN.me)).data,
    adminListUsers: async (search) => {
      const { data, total } = await send(ADMIN.users(search))
      return { users: data ?? [], total }
    },
    adminListAllDevices: async (search) => {
      const { data, total } = await send(ADMIN.allDevices(search))
      return { devices: data ?? [], total }
    },
    adminGetUser: async (userId) => (await send(ADMIN.user(userId))).data,
    adminUpdateUser: async (userId, patch) => (await send(ADMIN.user(userId), 'PATCH', patch)).data,
    adminDeleteUser: async (userId) => send(ADMIN.user(userId), 'DELETE'),
    adminSuspendUser: async (userId) => (await send(ADMIN.suspend(userId), 'POST')).data,
    adminUnsuspendUser: async (userId) => (await send(ADMIN.unsuspend(userId), 'POST')).data,
    adminTestNotification: async (userId) =>
      (await send(ADMIN.testNotification(userId), 'POST')).data,
    adminListDevices: async (userId) => (await send(ADMIN.devices(userId))).data ?? [],
    adminUpdateDevice: async (userId, id, patch) =>
      (await send(ADMIN.device(userId, id), 'PATCH', patch)).data,
    adminDeleteDevice: async (userId, id) => send(ADMIN.device(userId, id), 'DELETE'),
    adminDeviceCurrent: async (userId, id) => (await send(ADMIN.deviceCurrent(userId, id))).data,
    adminDeviceHistorical: async (userId, id, timeline) =>
      (await send(ADMIN.deviceHistorical(userId, id, timeline))).data ?? [],
    adminDeviceLocations: async (userId, id) =>
      (await send(ADMIN.deviceLocations(userId, id))).data ?? [],
    adminDeviceLogFilters: async (userId, id) =>
      (await send(ADMIN.deviceLogFilters(userId, id))).data,
    adminDeviceLogs: async (userId, id, page) => {
      const { data, next_before } = await send(ADMIN.deviceLogs(userId, id, page))
      return { logs: data ?? [], next: next_before }
    },
    adminListAdmins: async () => (await send(ADMIN.admins)).data ?? [],
    adminInviteAdmin: async (email) => (await send(ADMIN.admins, 'POST', { email })).data,
    adminRemoveAdmin: async (id) => send(ADMIN.admin(id), 'DELETE'),
  }
}

export function useApi() {
  const { getToken } = useAuth()
  return useMemo(
    () => ({
      listDevices: async () => (await request(PRIVATE.devices, {}, getToken)).data ?? [],
      updateDevice: async (id, patch) =>
        (
          await request(
            PRIVATE.device(id),
            { method: 'PATCH', body: JSON.stringify(patch) },
            getToken,
          )
        ).data,
      deleteDevice: async (id) => request(PRIVATE.device(id), { method: 'DELETE' }, getToken),
      getDeviceCurrent: async (id) => (await request(PRIVATE.deviceCurrent(id), {}, getToken)).data,
      getDeviceHistorical: async (id, timeline) =>
        (await request(PRIVATE.deviceHistorical(id, timeline), {}, getToken)).data ?? [],
      // Deletes every monitor you own (with its readings, logs and updates),
      // then your sign-in. Answers 204 No Content.
      deleteAccount: async () => request(PRIVATE.account, { method: 'DELETE' }, getToken),
      ...adminApi((path, method = 'GET', body) =>
        request(path, { method, body: body && JSON.stringify(body) }, getToken),
      ),
    }),
    [getToken],
  )
}

export async function getPublicDevice(id) {
  return (await request(PUBLIC.device(id))).data
}
export async function getPublicDeviceCurrent(id) {
  return (await request(PUBLIC.deviceCurrent(id))).data
}
export async function getPublicDeviceHistorical(id, timeline) {
  return (await request(PUBLIC.deviceHistorical(id, timeline))).data ?? []
}
// The release the backend was built from, e.g. "v0.4.4".
export async function getBackendVersion() {
  return (await request(PUBLIC.version)).data.version
}
export async function listPublicMapDevices() {
  return (await request(PUBLIC.mapDevices)).data ?? []
}
