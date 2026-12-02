// The backend answers failures as RFC 9457 problems, each with a `type` URL
// from its catalog (backend/internal/platform/problem/problem.go). The pages
// only need to know three things: is the reading missing, is the device
// missing, or did the request fail in a way worth retrying?

const DOCS_BASE = 'https://docs.air-iq.net/reference/errors/#'

// The problem types the dashboard tells apart. Each value is the type URL
// the backend sends; the anchor is the code in the error catalog.
export const PROBLEM = Object.freeze({
  // 404: Resource not found (the backend's generic not-found problem).
  notFound: `${DOCS_BASE}not-found`,
  // 404: the device exists but hasn't reported a reading yet.
  noReadings: `${DOCS_BASE}no-readings`,
  // 422: a path, query or body field failed validation.
  validation: `${DOCS_BASE}validation-error`,
  // 500: the server failed.
  internal: `${DOCS_BASE}internal-error`,
})

// errorKind sorts a failed request into:
// - 'no-readings': the device exists but hasn't reported yet.
// - 'not-found': the device isn't there (or its ID isn't a valid one).
// - 'unavailable': anything else, such as a dropped connection or a server
//   error. A network failure has no status at all. These are worth a retry.
export function errorKind(err) {
  if (err?.type === PROBLEM.noReadings) return 'no-readings'
  if (err?.type === PROBLEM.notFound) return 'not-found'
  // A malformed ID in the URL can never match a device.
  if (err?.type === PROBLEM.validation && err.errors?.some((item) => item.in === 'path')) {
    return 'not-found'
  }
  // A 404 without a problem type we know, such as one from a proxy.
  if (err?.status === 404 && !Object.values(PROBLEM).includes(err.type)) return 'not-found'
  return 'unavailable'
}

// errorMessage is the friendly sentence to show for a failed request. A
// validation problem names what to fix, so its detail is kept; anything else
// (a server error, a dropped connection) shows `fallback` instead of the raw
// message.
export function errorMessage(err, fallback) {
  if (err?.type === PROBLEM.validation) {
    return err.errors?.find((item) => item.detail)?.detail ?? err.detail ?? fallback
  }
  return fallback
}
