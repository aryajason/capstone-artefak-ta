import { LoaderCircle } from 'lucide-react'

// Shown while a page waits for data.
export default function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
      <LoaderCircle size={16} className="animate-spin" aria-hidden />
      {label}
    </div>
  )
}
