// Smoke tests: each page renders with the review mocks (src/review/) and gets
// past its loading state without throwing. The map itself needs WebGL, so
// MapLibre is stubbed; everything around it is real.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PublicMap } from '@/components/PublicMap'
import { DEVICE_IDS } from '@/review/fixtures'
import { AccountPage } from './AccountPage'
import { Dashboard } from './Dashboard'
import { DevicePage } from './DevicePage'
import { DeviceSettingsPage } from './DeviceSettingsPage'
import { LandingPage } from './LandingPage'
import { NotFoundPage } from './NotFoundPage'
import { PublicDevicePage } from './PublicDevicePage'
import { PublicMapPage } from './PublicMapPage'
import { VersionPage } from './VersionPage'

vi.mock('maplibre-gl', () => {
  class Stub {
    addControl() {}
    on() {}
    remove() {}
    resize() {}
    isStyleLoaded() {
      return false
    }
  }
  return {
    LngLatBounds: Stub,
    Map: Stub,
    NavigationControl: Stub,
    Popup: Stub,
    setWorkerUrl: () => {},
  }
})
vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url', () => ({ default: '' }))

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.matchMedia ??= () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
})

afterEach(cleanup)

const garden = DEVICE_IDS.garden

const PAGES = [
  ['landing', '/', '/', LandingPage, 'See the air our community breathes.'],
  ['map', '/map', '/map', PublicMapPage, 'Community air map'],
  ['public device', '/devices/:id', `/devices/${garden}`, PublicDevicePage, 'Back garden'],
  ['dashboard', '/app', '/app', Dashboard, 'Back garden'],
  ['account', '/app/account', '/app/account', AccountPage, 'riley@example.com'],
  ['device', '/app/devices/:id', `/app/devices/${garden}`, DevicePage, 'Back garden'],
  [
    'device settings',
    '/app/devices/:id/settings',
    `/app/devices/${garden}/settings`,
    DeviceSettingsPage,
    'Back garden',
  ],
  ['version', '/version', '/version', VersionPage, 'v0.0.0-review'],
  ['not found', '*', '/nowhere', NotFoundPage, /not found|couldn’t find/i],
]

describe('pages render with review data', () => {
  it.each(PAGES)('%s', async (_name, path, url, Page, text) => {
    render(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route
            path={path}
            element={<Page />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect((await screen.findAllByText(text, {}, { timeout: 3000 })).length).toBeGreaterThan(0)
  })
})

describe('public map overlay', () => {
  it('says the filters hide everything when sensors exist', () => {
    render(
      <PublicMap
        devices={[]}
        filtered
      />,
    )
    expect(screen.getByText('No sensors match these filters')).toBeTruthy()
  })

  it('says nobody shares a sensor yet when there are none', () => {
    render(<PublicMap devices={[]} />)
    expect(screen.getByText('No shared sensors here yet')).toBeTruthy()
  })
})

describe('city air on the landing page', () => {
  it('opens on the city with the most live monitors and switches to the map', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    expect(
      await screen.findByText(
        'Average of 3 live outdoor monitors · AQI 32–172',
        {},
        { timeout: 3000 },
      ),
    ).toBeTruthy()
    expect(screen.getByText('See full map').getAttribute('href')).toBe('/map?city=Lahore%2CPK')
    fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    expect(screen.getByRole('region', { name: 'Map of public Open AIQ sensors' })).toBeTruthy()
  })
})
