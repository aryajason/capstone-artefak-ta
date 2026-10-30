import { createContext, useContext } from 'react'
import type { Role, User } from '../types/index.ts'

// Who is logged in, shared with every page and layout. <SessionProvider> fills it in.
export type Session = {
  user: User | null
  loginAs: (role: Role) => void
  logout: () => void
}

export const SessionContext = createContext<Session | null>(null)

// Use this in any component to read the logged-in user: `const { user } = useSession()`.
export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) {
    throw new Error('useSession must be used inside <SessionProvider>')
  }
  return session
}
