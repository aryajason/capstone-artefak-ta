import { Navigate } from 'react-router'
import { homePaths } from './redirect.ts'
import { useSession } from './sessionContext.ts'

// What "/" shows: your dashboard if you're logged in, otherwise the login page.
export default function HomeRedirect() {
  const { user } = useSession()
  return <Navigate to={user ? homePaths[user.role] : '/login'} replace />
}
