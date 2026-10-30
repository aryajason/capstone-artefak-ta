import { useNavigate, useSearchParams } from 'react-router'
import { listFakeUsers } from '../../api/session.ts'
import { pathAfterLogin } from '../../auth/redirect.ts'
import { useSession } from '../../auth/sessionContext.ts'
import { roleLabels, type Role } from '../../types/index.ts'

// TEMPORARY: stands in for the login form so we can test layouts and role checks.
// Delete this file when the real login form is built.
export default function DevLogin() {
  const { loginAs } = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  function handleLogin(role: Role) {
    loginAs(role)
    navigate(pathAfterLogin(role, searchParams), { replace: true })
  }

  return (
    <section className="mt-6 rounded-card border border-line bg-surface p-card shadow-card">
      <h2 className="text-sm font-semibold text-heading">Log in as a fake user</h2>
      <p className="mt-1 text-xs text-muted">There is no real login yet. Pick a user to test the app.</p>
      <ul className="mt-4 space-y-2">
        {listFakeUsers().map((user) => (
          <li key={user.id}>
            <button
              type="button"
              onClick={() => handleLogin(user.role)}
              className="w-full rounded-control border border-line-strong bg-surface px-4 py-2 text-left text-xs hover:bg-surface-hover"
            >
              <span className="font-semibold text-heading">{roleLabels[user.role]}</span>
              <span className="text-muted"> · {user.name} ({user.email})</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
