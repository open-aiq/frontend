import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInMethodCount } from '@/lib/account'

import { EmailSection } from './EmailSection'
import { ConnectionsSection } from './ConnectionsSection'
import { PasswordSection } from './PasswordSection'
import { PasskeysSection } from './PasskeysSection'

export function SignInMethodsCard({ user }) {
  const methods = signInMethodCount(user)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign-in methods</CardTitle>
        <CardDescription>The ways you can get into your account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        {methods <= 1 && (
          <p className="rounded-lg border border-highlight/50 bg-highlight/10 p-3 text-sm text-muted-foreground">
            You have one way to sign in, so it can’t be removed yet. Add another one first.
          </p>
        )}
        <EmailSection
          user={user}
          methods={methods}
        />
        <ConnectionsSection
          user={user}
          methods={methods}
        />
        <PasswordSection
          user={user}
          methods={methods}
        />
        {user.passkeys?.length > 0 && (
          <PasskeysSection
            user={user}
            methods={methods}
          />
        )}
      </CardContent>
    </Card>
  )
}
