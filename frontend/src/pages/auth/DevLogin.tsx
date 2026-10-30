import { useNavigate, useSearchParams } from 'react-router'
import { listFakeUsers } from '../../api/session.ts'
import { pathAfterLogin } from '../../auth/redirect.ts'
import { useSession } from '../../auth/sessionContext.ts'
import Card from '../../components/Card.tsx'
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
    <Card title="Log in as a fake user" className="mt-6">
      <p className="text-xs text-muted">There is no real login yet. Pick a user to test the app.</p>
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
    </Card>
  )
}
