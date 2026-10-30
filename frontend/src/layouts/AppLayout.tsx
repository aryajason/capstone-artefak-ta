import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { loginPathFrom } from '../auth/redirect.ts'
import { useSession } from '../auth/sessionContext.ts'
import Sidebar from '../components/Sidebar.tsx'
import TopBar from '../components/TopBar.tsx'
import ForbiddenPage from '../pages/errors/ForbiddenPage.tsx'
import { navigation } from './navigation.ts'
import { useRouteHandle } from './useRouteHandle.ts'

// The layout for logged-in users: sidebar on the left, top bar and page on the right.
// It also guards the pages inside it: logged-out visitors go to /login, wrong roles see the 403 page.
export default function AppLayout() {
  const { user, logout } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const { title, role } = useRouteHandle()

  // Not logged in: go to the login page, remembering this page for afterwards.
  if (!user) {
    return <Navigate to={loginPathFrom(location)} replace />
  }

  // Logged in, but the page belongs to another role (the `role` in its route group).
  const isForbidden = role !== undefined && role !== user.role
  const { workspaceLabel, items } = navigation[user.role]

  function handleLogout() {
    // Leave this page first, then log out. In the other order this layout would briefly see
    // "nobody logged in" and remember this page in /login?from=..., so the next person to log in
    // would be sent here. flushSync makes the page change finish before logout() runs.
    navigate('/login', { replace: true, flushSync: true })
    logout()
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar workspaceLabel={workspaceLabel} items={items} user={user} onLogout={handleLogout} />
      {/* min-w-0 lets wide tables scroll inside the page instead of stretching it */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar pageTitle={isForbidden ? 'Access denied' : (title ?? '')} userName={user.name} />
        <main className="mx-auto w-full max-w-content flex-1 p-gutter md:p-page">
          {isForbidden ? <ForbiddenPage /> : <Outlet />}
        </main>
      </div>
    </div>
  )
}
