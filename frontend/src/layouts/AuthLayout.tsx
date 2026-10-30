import { Outlet } from 'react-router'
import BrandMark from '../components/BrandMark.tsx'

const department = 'Department of Computer Science and Electronics'

// The layout for /login and /forgot-password: a dark panel on the left (big screens only)
// and the form on the right.
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-text-active lg:flex lg:w-1/2">
        <BrandMark onDark subtitle={department} />
        <div className="max-w-md">
          <h1 className="mb-4 text-4xl font-bold tracking-tight">Thesis Artifact Repository</h1>
          <p className="text-sm leading-relaxed text-sidebar-text">
            A trusted institutional repository for submitting, reviewing, and verifying digital thesis artifacts.
          </p>
        </div>
        <p className="text-xs text-sidebar-text">{department} · Universitas Gadjah Mada</p>
      </div>

      <main className="flex w-full items-center justify-center p-gutter md:p-page lg:w-1/2">
        <div className="w-full max-w-md">
          {/* On smaller screens the dark panel is hidden, so show the logo above the form */}
          <div className="mb-6 lg:hidden">
            <BrandMark subtitle={department} />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
