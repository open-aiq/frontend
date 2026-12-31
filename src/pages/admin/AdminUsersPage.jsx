import { useCallback, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { useRequest } from '@/hooks/useRequest'
import { useApi } from '@/lib/api'
import { shortAgo } from '@/lib/format'

import {
  AdminPage,
  ListControls,
  PAGE_SIZE,
  Pager,
  RequestState,
  userName,
  USERS_CRUMB,
} from './shared'

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
]

export function AdminUsersPage() {
  const { adminListUsers } = useApi()
  const [search, setSearch] = useState({ query: '', status: '', offset: 0 })
  const users = useRequest(
    useCallback(() => adminListUsers({ ...search, limit: PAGE_SIZE }), [adminListUsers, search]),
  )

  return (
    <AdminPage
      title="Users"
      subtitle="People and their monitors"
      crumbs={[USERS_CRUMB]}
    >
      <ListControls
        id="admin-user-search"
        label="Name or email"
        onSearch={(query) => setSearch((prev) => ({ ...prev, query, offset: 0 }))}
        filter={{
          label: 'Status',
          options: STATUSES,
          value: search.status,
          onChange: (status) => setSearch((prev) => ({ ...prev, status, offset: 0 })),
        }}
      />

      <RequestState
        request={users}
        label="the users"
      >
        <UserList
          result={users.data}
          search={search}
          onPage={(offset) => setSearch((prev) => ({ ...prev, offset }))}
        />
      </RequestState>
    </AdminPage>
  )
}

function UserList({ result, search, onPage }) {
  const { users, total } = result
  if (users.length === 0) {
    const narrowed = search.query || search.status
    return (
      <div className="surface-raised">
        <EmptyState title={narrowed ? 'Nobody matches that' : 'No users here'}>
          {narrowed
            ? 'Try another filter, or part of a name or email.'
            : 'People show up here once they sign up.'}
        </EmptyState>
      </div>
    )
  }
  return (
    <>
      <ul className="divide-y surface-raised">
        {users.map((user) => (
          <li key={user.id}>
            <Link
              to={`/app/admin/users/${user.id}`}
              className="flex items-center gap-4 px-5 py-4 transition-colors outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Avatar
                imageUrl={user.image_url}
                name={userName(user)}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{userName(user)}</span>
                  <UserBadges user={user} />
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {user.email || 'No email'}
                </span>
              </span>
              <span className="hidden text-right text-sm text-muted-foreground sm:block">
                <span className="block">
                  {user.monitor_count} monitor{user.monitor_count === 1 ? '' : 's'}
                </span>
                <span className="block text-xs">
                  {user.last_active_at
                    ? `Active ${shortAgo(user.last_active_at)}`
                    : 'Not active yet'}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <Pager
        offset={search.offset}
        count={users.length}
        total={total}
        onPage={onPage}
      />
    </>
  )
}

export function UserBadges({ user }) {
  return (
    <>
      {user.is_admin && <Badge variant="secondary">Admin</Badge>}
      {user.suspended && <Badge variant="destructive">Suspended</Badge>}
    </>
  )
}
