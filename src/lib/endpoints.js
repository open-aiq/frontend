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
