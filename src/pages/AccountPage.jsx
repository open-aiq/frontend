import { useUser } from '@clerk/react'

import { AppShell } from '@/components/AppShell'
import { LoadingState } from '@/components/states'

import { ProfileCard } from './account/ProfileCard'
import { SignInMethodsCard } from './account/SignInMethodsCard'
import { DangerZoneCard } from './account/DangerZoneCard'

export function AccountPage() {
  const { isLoaded, user } = useUser()

  return (
    <AppShell
      backTo="/app"
      backLabel="Back to my monitors"
      title="Your account"
    >
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        {!isLoaded || !user ? (
          <main>
            <div className="p-5 surface-raised">
              <LoadingState label="Loading your account" />
            </div>
          </main>
        ) : (
          <main className="space-y-6">
            <ProfileCard user={user} />
            <SignInMethodsCard user={user} />
            <DangerZoneCard />
          </main>
        )}
      </div>
    </AppShell>
  )
}
