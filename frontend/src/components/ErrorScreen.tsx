import type { ReactNode } from 'react'

type ErrorScreenProps = {
  code: string // e.g. "404"
  title: string
  message: string
  action?: ReactNode // usually a button back to a safe page
}

// The body of the 403 and 404 pages.
export default function ErrorScreen({ code, title, message, action }: ErrorScreenProps) {
  return (
    <div className="flex flex-col items-center px-gutter py-20 text-center">
      <p className="text-sm font-semibold text-muted">{code}</p>
      <h1 className="mt-1 text-2xl font-bold text-heading">{title}</h1>
      <p className="mt-2 text-xs text-muted">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
