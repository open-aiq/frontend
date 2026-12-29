import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { makeMapDevices } from '@/review/fixtures'
import { MapBubbleCard, MapDeviceCard } from './MapCard'

afterEach(cleanup)

const devices = makeMapDevices()
const named = (name) => devices.find((device) => device.name === name)
const show = (card) => render(<MemoryRouter>{card}</MemoryRouter>)

describe('MapBubbleCard', () => {
  const group = devices.filter((device) => device.city === 'Lahore')

  it('leads with the average, its range and every monitor', () => {
    const onPick = vi.fn()
    show(
      <MapBubbleCard
        devices={group}
        onPick={onPick}
      />,
    )
    expect(screen.getByText('Lahore · 4 monitors')).toBeTruthy()
    expect(screen.getByText('111')).toBeTruthy()
    expect(screen.getByText('Average of 3 live outdoor monitors · AQI 32–172')).toBeTruthy()
    fireEvent.click(screen.getByText('Ridge lookout'))
    expect(onPick).toHaveBeenCalledWith(named('Ridge lookout'))
  })

  it('offers to zoom only when zooming would split it', () => {
    show(<MapBubbleCard devices={group} />)
    expect(screen.queryByText('Zoom in')).toBeNull()
  })
})

describe('MapDeviceCard', () => {
  it('links to the monitor and hides an offline one’s old reading', () => {
    show(<MapDeviceCard device={named('Ridge lookout')} />)
    expect(screen.queryByText('340')).toBeNull()
    expect(screen.getByRole('link').getAttribute('href')).toBe(
      `/devices/${named('Ridge lookout').id}`,
    )
  })
})
