// Smoke tests: each page renders with the review mocks (src/review/) and gets
// past its loading state without throwing. The map itself needs WebGL, so
// MapLibre is stubbed; everything around it is real.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PublicMap } from '@/components/PublicMap'
import { DEVICE_IDS } from '@/review/fixtures'
import { AccountPage } from './AccountPage'
import { AdminAdminsPage } from './admin/AdminAdminsPage'
import { AdminDevicePage } from './admin/AdminDevicePage'
import { AdminDevicesPage } from './admin/AdminDevicesPage'
import { AdminUserPage } from './admin/AdminUserPage'
import { AdminUsersPage } from './admin/AdminUsersPage'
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
  ['landing', '/', '/', LandingPage, 'See the air we breathe as a community.'],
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
  ['admin users', '/app/admin', '/app/admin', AdminUsersPage, 'Sam Lee'],
  [
    'admin user',
    '/app/admin/users/:userId/:section?',
    '/app/admin/users/user_sam/devices',
    AdminUserPage,
    'Firmware 0.6.2',
  ],
  [
    'admin device',
    '/app/admin/users/:userId/devices/:id/:section?',
    `/app/admin/users/user_sam/devices/${garden}/logs`,
    AdminDevicePage,
    'reconnect failed: timeout',
  ],
  ['admin devices', '/app/admin/devices', '/app/admin/devices', AdminDevicesPage, 'Back garden'],
  [
    'admin device locations',
    '/app/admin/users/:userId/devices/:id/:section?',
    `/app/admin/users/user_sam/devices/${garden}/locations`,
    AdminDevicePage,
    '1 Example Street',
  ],
  ['admin admins', '/app/admin/admins', '/app/admin/admins', AdminAdminsPage, 'alex@example.com'],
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

describe('cards on the landing page', () => {
  it('opens a card to explain each point', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Data control' }))
    const dialog = await screen.findByRole('dialog', { name: 'Data control' })
    expect(dialog.textContent).toContain('Every new sensor starts private.')
    expect(dialog.textContent).toContain('A city’s average comes from its outdoor sensors')

    // Closing turns the card back
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(document.querySelector('[data-flipped="away"]')).toBeNull()
    })
  })
})

describe('email on the landing page', () => {
  it('opens a card with the address and a link to the email app', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'hello.zeesh@gmail.com' }))
    const dialog = await screen.findByRole('dialog', { name: 'Say hello' })
    expect(dialog.textContent).toContain('hello.zeesh@gmail.com')
    expect(screen.getByText('Open email app').getAttribute('href')).toBe(
      'mailto:hello.zeesh@gmail.com',
    )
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

describe('admin pages', () => {
  const show = (path, url, Page) =>
    render(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route
            path={path}
            element={<Page />}
          />
          <Route
            path="*"
            element={<p>elsewhere</p>}
          />
        </Routes>
      </MemoryRouter>,
    )
  const wait = { timeout: 3000 }
  const USER_PATH = '/app/admin/users/:userId/:section?'
  const DEVICE_PATH = '/app/admin/users/:userId/devices/:id/:section?'

  it('lets sharing be turned off but not on', async () => {
    show(
      DEVICE_PATH,
      `/app/admin/users/user_sam/devices/${DEVICE_IDS.kitchen}/settings`,
      AdminDevicePage,
    )
    await screen.findByText('Only the owner can turn sharing on.', {}, wait)
    expect(screen.queryByRole('button', { name: 'Edit sharing' })).toBeNull()
    cleanup()
    show(DEVICE_PATH, `/app/admin/users/user_sam/devices/${garden}/settings`, AdminDevicePage)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit sharing' }, wait))
    const on = screen.getByRole('switch', { name: 'Public monitor' })
    expect(on.getAttribute('aria-disabled')).not.toBe('true')
  })

  it('edits a monitor in a dialog, and keeps it when cancelled', async () => {
    show(DEVICE_PATH, `/app/admin/users/user_sam/devices/${garden}/settings`, AdminDevicePage)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit details' }, wait))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Shed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), wait)
    expect(screen.queryByText('Shed')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Edit details' }))
    expect(screen.getByLabelText('Name').value).toBe('Back garden')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Shed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), wait)
    expect(screen.getAllByText('Shed').length).toBeGreaterThan(0)
  })

  it('shows the way back in the breadcrumb', async () => {
    show(DEVICE_PATH, `/app/admin/users/user_sam/devices/${garden}/logs`, AdminDevicePage)
    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' }, wait)
    await waitFor(() => expect(trail.textContent).toContain('Sam Lee'), wait)
    expect(trail.querySelector('[aria-current="page"]').textContent).toBe('Logs')
    expect([...trail.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/app/admin',
      '/app/admin/users/user_sam',
      '/app/admin/users/user_sam/devices',
      `/app/admin/users/user_sam/devices/${garden}`,
    ])
  })

  it('shows one menu at a time', async () => {
    const links = () =>
      [...screen.getByRole('navigation', { name: 'Admin sections' }).querySelectorAll('a')].map(
        (a) => a.textContent,
      )
    show('/app/admin', '/app/admin', AdminUsersPage)
    expect(links()).toEqual(['Users', 'Monitors', 'Admins'])
    cleanup()
    show(USER_PATH, '/app/admin/users/user_sam', AdminUserPage)
    expect(links()).toEqual(['Profile', 'Monitors', 'Account access'])
    cleanup()
    show(DEVICE_PATH, `/app/admin/users/user_sam/devices/${garden}`, AdminDevicePage)
    expect(links()).toEqual(['Readings', 'History', 'Locations', 'Logs', 'Settings'])
  })

  it('filters logs by the levels the monitor has, older pages included', async () => {
    show(DEVICE_PATH, `/app/admin/users/user_sam/devices/${garden}/logs`, AdminDevicePage)
    await screen.findAllByText('started, reset reason: power on', {}, wait)
    // The mock monitor never logs at debug, so that isn't offered.
    const filter = await screen.findByRole('group', { name: 'Level' }, wait)
    expect([...filter.querySelectorAll('button')].map((button) => button.textContent)).toEqual([
      'All',
      'Info',
      'Warn',
      'Error',
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Info' }))
    await screen.findAllByText('connected', {}, wait)
    const count = screen.getAllByText('connected').length
    expect(screen.queryByText('reconnect failed: timeout')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Load older logs' }))
    await waitFor(
      () => expect(screen.getAllByText('connected').length).toBeGreaterThan(count),
      wait,
    )
    expect(screen.queryByText('reconnect failed: timeout')).toBeNull()
  })

  it('narrows logs by tag as well as level', async () => {
    show(DEVICE_PATH, `/app/admin/users/user_sam/devices/${garden}/logs`, AdminDevicePage)
    fireEvent.click(await screen.findByRole('combobox', { name: 'Tag' }, wait))
    const options = await screen.findAllByRole('option', {}, wait)
    expect(options.map((option) => option.textContent)).toEqual([
      'All tags',
      'boot',
      'sensor',
      'wifi',
    ])
    const wifi = options.at(-1)
    fireEvent.pointerDown(wifi)
    fireEvent.mouseUp(wifi)
    fireEvent.click(wifi)
    await waitFor(
      () => expect(screen.queryByText('read failed: checksum mismatch')).toBeNull(),
      wait,
    )
    await screen.findAllByText('reconnect failed: timeout', {}, wait)
    expect(screen.getAllByText('connected').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Error', hidden: true }))
    expect(await screen.findByText('No logs match that', {}, wait)).toBeTruthy()
  })

  it('filters users by status', async () => {
    show('/app/admin', '/app/admin', AdminUsersPage)
    await screen.findByText('Sam Lee', {}, wait)
    fireEvent.click(screen.getByRole('button', { name: 'Suspended' }))
    expect(await screen.findByText('Noor Khan', {}, wait)).toBeTruthy()
    expect(screen.queryByText('Sam Lee')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Active' }))
    expect(await screen.findByText('Sam Lee', {}, wait)).toBeTruthy()
    expect(screen.queryByText('Noor Khan')).toBeNull()
  })

  it('filters admins by status', async () => {
    show('/app/admin/admins', '/app/admin/admins', AdminAdminsPage)
    await screen.findByText('riley@example.com', {}, wait)
    fireEvent.click(screen.getByRole('button', { name: 'Invited' }))
    expect(screen.queryByText('riley@example.com')).toBeNull()
    expect(screen.getByText('alex@example.com')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Admins' }))
    expect(screen.queryByText('alex@example.com')).toBeNull()
  })

  it('links a monitor to its owner, unless it has none', async () => {
    show('/app/admin/devices', '/app/admin/devices', AdminDevicesPage)
    const name = await screen.findByText('Kitchen', {}, wait)
    expect(name.closest('a').getAttribute('href')).toBe(
      `/app/admin/users/user_sam/devices/${DEVICE_IDS.kitchen}`,
    )
    expect(screen.getByText(/^No owner/).closest('a')).toBeNull()
  })

  it('invites an admin in a dialog', async () => {
    show('/app/admin/admins', '/app/admin/admins', AdminAdminsPage)
    fireEvent.click(await screen.findByRole('button', { name: 'Invite an admin' }, wait))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Invite' }))
    expect(await screen.findByText('new@example.com', {}, wait)).toBeTruthy()
  })

  it('offers no way to suspend or delete an admin', async () => {
    show(USER_PATH, '/app/admin/users/user_review/access', AdminUserPage)
    await screen.findByText(/Remove their admin access first/, {}, wait)
    expect(screen.queryByRole('button', { name: 'Suspend account' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Delete account' })).toBeNull()
  })

  it('suspends after asking', async () => {
    show(USER_PATH, '/app/admin/users/user_sam/access', AdminUserPage)
    fireEvent.click(await screen.findByRole('button', { name: 'Suspend account' }, wait))
    expect(screen.getByText('Suspend Sam Lee?')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Suspend account' }).at(-1))
    expect(await screen.findByRole('button', { name: 'Restore account' }, wait)).toBeTruthy()
  })

  it('sends a test notification', async () => {
    show(USER_PATH, '/app/admin/users/user_sam', AdminUserPage)
    fireEvent.click(await screen.findByRole('button', { name: 'Send test notification' }, wait))
    expect(await screen.findByText('Sent to 1 phone.', {}, wait)).toBeTruthy()
  })

  it('explains why the last admin stays', async () => {
    show('/app/admin/admins', '/app/admin/admins', AdminAdminsPage)
    fireEvent.click(await screen.findByRole('button', { name: 'Remove riley@example.com' }, wait))
    fireEvent.click(screen.getByRole('button', { name: 'Remove admin' }))
    await waitFor(() => expect(screen.getByText(/last admin can’t be removed/)).toBeTruthy(), wait)
  })

  it('says so when the user is gone', async () => {
    show(USER_PATH, '/app/admin/users/user_gone', AdminUserPage)
    expect(await screen.findByText('Couldn’t find this user', {}, wait)).toBeTruthy()
  })
})
