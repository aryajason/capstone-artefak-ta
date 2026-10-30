import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import EmptyState from './EmptyState.tsx'

// One column: its heading, and what to show in each row's cell.
export type Column<Row> = {
  header: string
  cell: (row: Row) => ReactNode
  className?: string // e.g. 'whitespace-nowrap' or 'text-right'
}

type TableProps<Row> = {
  columns: Column<Row>[]
  rows: Row[]
  rowKey: (row: Row) => string
  rowHref?: (row: Row) => string // makes each row open this page; the first column becomes the link
  emptyTitle?: string
  emptyDescription?: string
}

// A table that scrolls sideways on narrow phones instead of squashing.
// Example: <Table columns={columns} rows={submissions} rowKey={(s) => s.id} />
export default function Table<Row>({
  columns,
  rows,
  rowKey,
  rowHref,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
}: TableProps<Row>) {
  const navigate = useNavigate()

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  // Clicking anywhere on a row opens it, unless the click was on a link or button inside the row.
  function handleRowClick(event: MouseEvent, href: string) {
    if (!(event.target as HTMLElement).closest('a, button')) {
      navigate(href)
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line text-2xs font-semibold tracking-wider text-muted uppercase">
            {columns.map((column) => (
              <th key={column.header} scope="col" className={`px-card py-4 whitespace-nowrap ${column.className ?? ''}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-xs text-body">
          {rows.map((row) => {
            const href = rowHref?.(row)
            return (
              <tr
                key={rowKey(row)}
                onClick={href ? (event) => handleRowClick(event, href) : undefined}
                className={`transition hover:bg-surface-hover ${href ? 'cursor-pointer' : ''}`}
              >
                {columns.map((column, index) => (
                  <td key={column.header} className={`px-card py-4 ${column.className ?? ''}`}>
                    {href && index === 0 ? (
                      <Link to={href} className="font-semibold text-heading hover:underline">
                        {column.cell(row)}
                      </Link>
                    ) : (
                      column.cell(row)
                    )}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
