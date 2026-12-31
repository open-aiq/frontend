import { lazy, Suspense } from 'react'
import { RedirectToSignIn, Show, SignIn, SignUp } from '@clerk/react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ErrorBoundary'
import { MonitorIllustration } from '@/components/MonitorIllustration'
import { Toaster } from '@/components/ui/sonner'

const AccountPage = lazy(() =>
  import('@/pages/AccountPage').then(({ AccountPage }) => ({ default: AccountPage })),
)
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then(({ AdminUsersPage }) => ({
    default: AdminUsersPage,
  })),
)
const AdminAdminsPage = lazy(() =>
  import('@/pages/admin/AdminAdminsPage').then(({ AdminAdminsPage }) => ({
    default: AdminAdminsPage,
  })),
)
const AdminDevicesPage = lazy(() =>
  import('@/pages/admin/AdminDevicesPage').then(({ AdminDevicesPage }) => ({
    default: AdminDevicesPage,
  })),
)
const AdminUserPage = lazy(() =>
  import('@/pages/admin/AdminUserPage').then(({ AdminUserPage }) => ({ default: AdminUserPage })),
)
const AdminDevicePage = lazy(() =>
  import('@/pages/admin/AdminDevicePage').then(({ AdminDevicePage }) => ({
    default: AdminDevicePage,
  })),
)
const Dashboard = lazy(() =>
  import('@/pages/Dashboard').then(({ Dashboard }) => ({ default: Dashboard })),
)
const DevicePage = lazy(() =>
  import('@/pages/DevicePage').then(({ DevicePage }) => ({ default: DevicePage })),
)
const DeviceSettingsPage = lazy(() =>
  import('@/pages/DeviceSettingsPage').then(({ DeviceSettingsPage }) => ({
    default: DeviceSettingsPage,
  })),
)
const LandingPage = lazy(() =>
  import('@/pages/LandingPage').then(({ LandingPage }) => ({ default: LandingPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then(({ NotFoundPage }) => ({ default: NotFoundPage })),
)
const PublicDevicePage = lazy(() =>
  import('@/pages/PublicDevicePage').then(({ PublicDevicePage }) => ({
    default: PublicDevicePage,
  })),
)
const PublicMapPage = lazy(() =>
  import('@/pages/PublicMapPage').then(({ PublicMapPage }) => ({ default: PublicMapPage })),
)
const VersionPage = lazy(() =>
  import('@/pages/VersionPage').then(({ VersionPage }) => ({ default: VersionPage })),
)

// The visual playground exists only in review mode (`make review`). The mode
// check is static, so production builds drop it entirely.
const Playground =
  import.meta.env.MODE === 'review'
    ? lazy(() => import('@/review/Playground').then(({ Playground }) => ({ default: Playground })))
    : null

function RouteFallback() {
  return (
    <main
      className="grid min-h-screen place-items-center bg-background surface-glow"
      aria-busy="true"
    >
      <MonitorIllustration label="Loading" />
    </main>
  )
}

function Private({ children }) {
  const location = useLocation()
  const redirectUrl = `${location.pathname}${location.search}`
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <RedirectToSignIn redirectUrl={redirectUrl} />
      </Show>
    </>
  )
}

function AuthPage({ children }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 surface-glow">
      {children}
    </main>
  )
}

function LegacyPublicDeviceRedirect() {
  const { id } = useParams()
  return (
    <Navigate
      to={`/devices/${id}`}
      replace
    />
  )
}

export default function App() {
  const { pathname } = useLocation()
  return (
    <>
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route
              path="/sign-in/*"
              element={
                <AuthPage>
                  <SignIn />
                </AuthPage>
              }
            />
            <Route
              path="/sign-up/*"
              element={
                <AuthPage>
                  <SignUp />
                </AuthPage>
              }
            />
            <Route
              path="/"
              element={<LandingPage />}
            />
            {Playground && (
              <Route
                path="/playground"
                element={<Playground />}
              />
            )}
            <Route
              path="/map"
              element={<PublicMapPage />}
            />
            <Route
              path="/devices/:id"
              element={<PublicDevicePage />}
            />
            <Route
              path="/version"
              element={<VersionPage />}
            />
            <Route
              path="/public"
              element={
                <Navigate
                  to="/map"
                  replace
                />
              }
            />
            <Route
              path="/public/devices/:id"
              element={<LegacyPublicDeviceRedirect />}
            />
            <Route
              path="/app"
              element={
                <Private>
                  <Dashboard />
                </Private>
              }
            />
            <Route
              path="/app/account"
              element={
                <Private>
                  <AccountPage />
                </Private>
              }
            />
            <Route
              path="/app/devices/:id"
              element={
                <Private>
                  <DevicePage />
                </Private>
              }
            />
            <Route
              path="/app/devices/:id/settings"
              element={
                <Private>
                  <DeviceSettingsPage />
                </Private>
              }
            />
            <Route
              path="/app/admin"
              element={
                <Private>
                  <AdminUsersPage />
                </Private>
              }
            />
            <Route
              path="/app/admin/devices"
              element={
                <Private>
                  <AdminDevicesPage />
                </Private>
              }
            />
            <Route
              path="/app/admin/admins"
              element={
                <Private>
                  <AdminAdminsPage />
                </Private>
              }
            />
            <Route
              path="/app/admin/users/:userId/:section?"
              element={
                <Private>
                  <AdminUserPage />
                </Private>
              }
            />
            <Route
              path="/app/admin/users/:userId/devices/:id/:section?"
              element={
                <Private>
                  <AdminDevicePage />
                </Private>
              }
            />
            <Route
              path="*"
              element={<NotFoundPage />}
            />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <Toaster
        richColors
        position="bottom-right"
      />
    </>
  )
}
