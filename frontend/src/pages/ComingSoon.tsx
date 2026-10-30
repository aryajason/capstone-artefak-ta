import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'

// TEMPORARY: what every page shows until it is built. Delete this file once no page uses it.
// The link list below is only for clicking through the skeleton; real navigation comes with the
// role layouts in Step 4.
const skeletonLinks = [
  { group: 'Anyone', links: ['/login', '/forgot-password'] },
  { group: 'Student', links: ['/dashboard', '/upload', '/submissions', '/submissions/demo-id'] },
  { group: 'Admin', links: ['/admin', '/admin/submissions', '/admin/submissions/demo-id', '/admin/audit-logs'] },
  { group: 'Faculty admin', links: ['/faculty', '/faculty/verify'] },
  { group: 'Visitor', links: ['/repository', '/repository/demo-id'] },
  { group: 'Errors', links: ['/this-page-does-not-exist'] },
]

type ComingSoonProps = {
  title: string
  role: string
  children?: ReactNode // extra content shown under the "Coming soon" line
}

export default function ComingSoon({ title, role, children }: ComingSoonProps) {
  const { pathname } = useLocation()
  const { id } = useParams()

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm font-medium text-slate-500">{role}</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-600">
        Coming soon. Route: <code className="break-all rounded bg-slate-100 px-1">{pathname}</code>
        {id && (
          <>
            {' '}
            (id: <code className="rounded bg-slate-100 px-1">{id}</code>)
          </>
        )}
      </p>

      {children}

      <nav className="mt-10 border-t border-slate-200 pt-6">
        <h2 className="text-sm font-semibold text-slate-700">Skeleton routes</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {skeletonLinks.map(({ group, links }) => (
            <div key={group}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</h3>
              <ul className="mt-1 space-y-1">
                {links.map((to) => (
                  <li key={to}>
                    <Link to={to} className="text-blue-700 hover:underline">
                      {to}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </main>
  )
}
