// Every backend path the dashboard calls, relative to VITE_API_URL (which
// ends in /api/v1). The backend defines them in internal/<domain>/routes.go;
// the API reference lists them at https://docs.air-iq.net/reference/api/.
// Paths that take an ID are functions, so callers never build URLs by hand.

const q = encodeURIComponent

// Signed-in routes: need a Clerk session token.
export const PRIVATE = Object.freeze({
  // GET the monitors you own. PATCH or DELETE one by ID.
  devices: '/devices',
  device: (id) => `/devices/${id}`,
  // GET the latest reading of a monitor you own.
  deviceCurrent: (id) => `/devices/${id}/current`,
  // GET readings over a timeline, such as 24h or 7d.
  deviceHistorical: (id, timeline) => `/devices/${id}/historical?timeline=${q(timeline)}`,
  // DELETE your account and every monitor you own.
  account: '/account',
})

// Public routes: no sign-in.
export const PUBLIC = Object.freeze({
  // GET a monitor that was made public.
  device: (id) => `/public/devices/${id}`,
  deviceCurrent: (id) => `/public/devices/${id}/current`,
  deviceHistorical: (id, timeline) => `/public/devices/${id}/historical?timeline=${q(timeline)}`,
  // GET the monitors shown on the community map.
  mapDevices: '/public/map/devices',
  // GET the release the backend was built from.
  version: '/version',
})

const adminUser = (userId) => `/admin/users/${q(userId)}`
const adminDevice = (userId, id) => `${adminUser(userId)}/devices/${id}`

// Admin routes: need the session token of an admin.
export const ADMIN = Object.freeze({
  // GET answers 200 for admins and 403 for everyone else.
  me: '/admin/me',
  // GET a page of users, optionally only `active` or `suspended` ones.
  users: ({ query = '', status = '', limit, offset = 0 }) =>
    `/admin/users?query=${q(query)}&status=${q(status)}&limit=${limit}&offset=${offset}`,
  // GET a page of every account's monitors, optionally only `public` or
  // `private` ones.
  allDevices: ({ query = '', visibility = '', limit, offset = 0 }) =>
    `/admin/devices?query=${q(query)}&visibility=${q(visibility)}&limit=${limit}&offset=${offset}`,
  // GET, PATCH or DELETE one user.
  user: adminUser,
  // POST to block or allow sign-in.
  suspend: (userId) => `${adminUser(userId)}/suspend`,
  unsuspend: (userId) => `${adminUser(userId)}/unsuspend`,
  // POST to send a test push to a user's phones.
  testNotification: (userId) => `${adminUser(userId)}/test-notification`,
  // GET a user's monitors. PATCH or DELETE one by ID.
  devices: (userId) => `${adminUser(userId)}/devices`,
  device: adminDevice,
  deviceCurrent: (userId, id) => `${adminDevice(userId, id)}/current`,
  deviceHistorical: (userId, id, timeline) =>
    `${adminDevice(userId, id)}/historical?timeline=${q(timeline)}`,
  // GET the 50 latest locations, newest first.
  deviceLocations: (userId, id) => `${adminDevice(userId, id)}/locations`,
  // GET the levels and tags a monitor has logs with.
  deviceLogFilters: (userId, id) => `${adminDevice(userId, id)}/log-filters`,
  // GET logs, newest first. `only` is the one level to include, `tag` the
  // one tag, and `before` the cursor of the next page.
  deviceLogs: (userId, id, { only = '', tag = '', before } = {}) =>
    `${adminDevice(userId, id)}/logs?only=${q(only)}&tag=${q(tag)}${before == null ? '' : `&before=${before}`}`,
  // GET the admins or POST an invitation. DELETE one by ID.
  admins: '/admin/admins',
  admin: (id) => `/admin/admins/${id}`,
})
