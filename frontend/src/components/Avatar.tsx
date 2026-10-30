type AvatarProps = {
  name: string
  onDark?: boolean // true inside the dark sidebar
}

// A circle with someone's initials: "Maya Chen" -> "MC".
export default function Avatar({ name, onDark = false }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

  return (
    <span
      title={name}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        onDark ? 'bg-sidebar-hover text-sidebar-text-active' : 'bg-line-strong text-muted'
      }`}
    >
      {initials}
    </span>
  )
}
