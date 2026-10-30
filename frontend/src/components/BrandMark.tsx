type BrandMarkProps = {
  subtitle?: string
  onDark?: boolean // true on the dark sidebar and the dark login panel
  hideTextOnMobile?: boolean // the narrow phone sidebar only has room for the logo
}

// The "UGM" logo with the university name next to it.
export default function BrandMark({
  subtitle = 'Computer Science & Electronics',
  onDark = false,
  hideTextOnMobile = false,
}: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`shrink-0 rounded px-2 py-1 text-xs font-bold ${
          onDark ? 'bg-surface text-heading' : 'bg-sidebar text-sidebar-text-active'
        }`}
      >
        UGM
      </span>
      <div className={hideTextOnMobile ? 'hidden md:block' : undefined}>
        <p className={`text-xs leading-tight font-semibold ${onDark ? 'text-sidebar-text-active' : 'text-heading'}`}>
          Universitas Gadjah Mada
        </p>
        <p className={`text-3xs ${onDark ? 'text-sidebar-text' : 'text-subtle'}`}>{subtitle}</p>
      </div>
    </div>
  )
}
