import { Link, Outlet, useLocation } from 'react-router'
import { loginPathFrom } from '../auth/redirect.ts'
import BrandMark from '../components/BrandMark.tsx'
import Button from '../components/Button.tsx'

// The layout for visitors who aren't logged in: a simple header and the page below it.
export default function PublicLayout() {
  const location = useLocation()

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-gutter py-4 md:px-page">
        <Link to="/repository">
          <BrandMark subtitle="Thesis Artifact Repository" />
        </Link>
        {/* After logging in, come back to the page being viewed */}
        <Button variant="secondary" to={loginPathFrom(location)}>
          Log in
        </Button>
      </header>
      <main className="mx-auto w-full max-w-content p-gutter md:p-page">
        <Outlet />
      </main>
    </div>
  )
}
