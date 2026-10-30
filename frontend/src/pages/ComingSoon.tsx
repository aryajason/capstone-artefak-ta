import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import Card from '../components/Card.tsx'
import PageHeader from '../components/PageHeader.tsx'

// TEMPORARY: what every page shows until it is built. Delete this file once no page uses it.
// The link list below is for jumping between roles' pages while testing (e.g. to see the 403 page).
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
  children?: ReactNode // extra content shown under the "Coming soon" card
}

export default function ComingSoon({ title, role, children }: ComingSoonProps) {
  const { pathname } = useLocation()
  const { id } = useParams()

  return (
    <>
      <PageHeader title={title} description={`${role} page`} />

      <Card>
        <p className="text-xs text-muted">
          Coming soon. Route: <code className="rounded bg-surface-hover px-1 break-all">{pathname}</code>
          {id && (
            <>
              {' '}
              (id: <code className="rounded bg-surface-hover px-1">{id}</code>)
            </>
          )}
        </p>
      </Card>

      {children}

      <Card title="Skeleton routes" className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {skeletonLinks.map(({ group, links }) => (
            <div key={group}>
              <h3 className="text-2xs font-semibold tracking-wide text-muted uppercase">{group}</h3>
              <ul className="mt-1 space-y-1">
                {links.map((to) => (
                  <li key={to}>
                    <Link to={to} className="text-xs font-medium text-body break-all hover:underline">
                      {to}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
