import type { ReactNode } from 'react'

type CardProps = {
  children: ReactNode
  title?: string // shown in a header row above the content
  action?: ReactNode // e.g. a button on the right of the header row
  flush?: boolean // no padding around the content, for tables and lists that reach the edges
  className?: string // only for placing the card (margins, grid columns), not for colors
}

// The white box with a light border that holds most content.
export default function Card({ children, title, action, flush = false, className = '' }: CardProps) {
  return (
    <section className={`rounded-card border border-line bg-surface shadow-card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 border-b border-line px-card py-4">
          {title && <h2 className="text-sm font-semibold text-heading">{title}</h2>}
          {action}
        </div>
      )}
      {flush ? children : <div className="p-card">{children}</div>}
    </section>
  )
}
