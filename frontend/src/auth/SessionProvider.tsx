import { useMemo, useState, type ReactNode } from 'react'
import * as sessionApi from '../api/session.ts'
import type { Role } from '../types/index.ts'
import { SessionContext, type Session } from './sessionContext.ts'

// Keeps the logged-in user in React state, so the screen updates when someone logs in or out.
export default function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(sessionApi.getCurrentUser)

  const session = useMemo<Session>(
    () => ({
      user,
      loginAs: (role: Role) => setUser(sessionApi.loginAs(role)),
      logout: () => {
        sessionApi.logout()
        setUser(null)
      },
    }),
    [user],
  )

  return <SessionContext value={session}>{children}</SessionContext>
}
