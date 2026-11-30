import { useCallback } from 'react'

import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'

// useOwnedDevice finds one of your monitors by its ID. There's no
// GET /devices/{id}, so it reads the list. `state` is 'loading', 'ready',
// 'missing' (the list loaded and the monitor isn't in it, so it's gone, not a
// hiccup) or 'error'.
export function useOwnedDevice(id) {
  const { listDevices } = useApi()
  const request = useCallback(
    async () => (await listDevices()).find((device) => device.id === id) ?? null,
    [id, listDevices],
  )
  const { data, state, retry, setData } = useRequest(request)
  return {
    device: data ?? null,
    state: state === 'ready' && !data ? 'missing' : state,
    retry,
    setDevice: setData,
  }
}
