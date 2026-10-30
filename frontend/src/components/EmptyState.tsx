import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

type EmptyStateProps = {
  title: string
  description?: string
  action?: ReactNode // e.g. a button to create the first item
}

// Shown when the data loaded fine but there is nothing to show yet.
export default function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-gutter py-12 text-center">
      <Inbox size={24} className="text-subtle" aria-hidden />
      <p className="mt-3 text-sm font-semibold text-heading">{title}</p>
      {description && <p className="mt-1 text-xs text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
