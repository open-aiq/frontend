import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { MonitorCard } from '@/components/MonitorCard'
import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'
import { errorKind } from '@/lib/errors'

// DeviceCard loads a device's latest reading and shows it as a MonitorCard.
export function DeviceCard({ device }) {
  const { getDeviceCurrent } = useApi()
  const navigate = useNavigate()
  const current = useRequest(
    useCallback(() => getDeviceCurrent(device.id), [device.id, getDeviceCurrent]),
  )

  return (
    <MonitorCard
      device={device}
      current={current.data ?? null}
      loading={current.state === 'loading'}
      // Only "no readings yet" is an empty card; anything else is unavailable.
      unavailable={current.state === 'error' && errorKind(current.error) !== 'no-readings'}
      onOpen={() => navigate(`/app/devices/${device.id}`)}
    />
  )
}
