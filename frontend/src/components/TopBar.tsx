import Avatar from './Avatar.tsx'

type TopBarProps = {
  pageTitle: string
  userName: string
}

// The white bar above the page: "DCSE Thesis Artifact Repository / <page>" and the user's initials.
export default function TopBar({ pageTitle, userName }: TopBarProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-gutter py-4 text-xs text-muted md:px-page">
      <p className="truncate">
        <span className="hidden sm:inline">DCSE Thesis Artifact Repository / </span>
        <span className="font-medium text-body">{pageTitle}</span>
      </p>
      <Avatar name={userName} />
    </header>
  )
}
