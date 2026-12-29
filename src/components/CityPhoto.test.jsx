import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { groupByCity } from '@/lib/map'
import { makeMapDevices } from '@/review/fixtures'
import { CityBackdrop, CityPicker, PhotoCredits } from './CityPhoto'

afterEach(cleanup)

const cities = groupByCity(makeMapDevices())
const lahore = cities.find((city) => city.city === 'Lahore')

describe('CityPicker', () => {
  it('opens every city as a widget with its AQI, and reports a pick', async () => {
    const onPick = vi.fn()
    render(
      <CityPicker
        cities={cities}
        city={lahore}
        onPick={onPick}
      />,
    )
    const trigger = screen.getByRole('combobox', { name: 'Choose a city' })
    expect(trigger.textContent).toContain('Lahore, Pakistan')
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(await screen.findAllByRole('option')).toHaveLength(cities.length)
    const karachi = screen.getByRole('option', { name: /Karachi/ })
    expect(karachi.textContent).toContain('58')
    fireEvent.keyDown(karachi, { key: 'Enter' })
    fireEvent.click(karachi)
    await waitFor(() => expect(onPick.mock.calls[0]?.[0]).toBe('Karachi,PK'))
  })
})

describe('CityBackdrop', () => {
  it('draws a skyline without a photo, or when the photo fails', () => {
    const { container, rerender } = render(<CityBackdrop aqi={40} />)
    expect(container.querySelector('svg')).toBeTruthy()
    rerender(
      <CityBackdrop
        aqi={40}
        photo={lahore.photo}
      />,
    )
    expect(container.querySelector('svg')).toBeNull()
    fireEvent.error(container.querySelector('img'))
    expect(container.querySelector('svg')).toBeTruthy()
  })
})

describe('PhotoCredits', () => {
  it('credits each photo with its author and licence', () => {
    render(<PhotoCredits cities={cities} />)
    expect(screen.getByText(lahore.photo.author).getAttribute('href')).toBe(lahore.photo.source_url)
    expect(screen.getAllByText(lahore.photo.license).length).toBeGreaterThan(0)
  })
})
