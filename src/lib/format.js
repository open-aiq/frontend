// shortAgo turns a timestamp into "just now", "5m ago", "3h ago" or "2d ago",
// the same wording as the mobile app's status line.
export function shortAgo(value, now = Date.now()) {
  if (!value) return '--m ago'
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return '--m ago'
  const minutes = Math.max(0, Math.round((now - time) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

// lastCheckedIn finishes "Your monitor …": "last checked in 5m ago", or
// "hasn’t checked in yet" when there's no time to show.
export function lastCheckedIn(value, now = Date.now()) {
  const ago = shortAgo(value, now)
  return ago === '--m ago' ? 'hasn’t checked in yet' : `last checked in ${ago}`
}

// formatNumber shows a reading with fixed digits, or "--" when it's unknown.
export function formatNumber(value, digits = 1) {
  return value == null || Number.isNaN(Number(value)) ? '--' : Number(value).toFixed(digits)
}

const DATE = { month: 'short', day: 'numeric', year: 'numeric' }

// formatDate shows a timestamp in the viewer's locale, "Jan 5, 2026" by
// default, or null when it's missing or unreadable. Pass Intl options for
// another shape, such as a time.
export function formatDate(value, options = DATE) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString(undefined, options)
}
