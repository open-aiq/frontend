import { useCallback, useEffect, useState } from 'react'

// useRequest runs `request` (a memoized async function) and tracks its result:
// `state` is 'loading', 'ready' or 'error'. It runs again whenever `request`
// changes or `retry` is called, and ignores answers that arrive after that.
// `setData` replaces the data in place, for example after a save.
export function useRequest(request) {
  const [result, setResult] = useState({ state: 'loading', data: undefined, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setResult((prev) => ({ ...prev, state: 'loading', error: null }))
    request().then(
      (data) => active && setResult({ state: 'ready', data, error: null }),
      (error) => active && setResult({ state: 'error', data: undefined, error }),
    )
    return () => {
      active = false
    }
  }, [request, attempt])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])
  const setData = useCallback((data) => setResult({ state: 'ready', data, error: null }), [])
  return { ...result, retry, setData }
}
