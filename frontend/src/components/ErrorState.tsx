import { CircleAlert } from 'lucide-react'
import Button from './Button.tsx'

type ErrorStateProps = {
  title?: string
  message?: string
  onRetry?: () => void // shows a "Try again" button
}

// Shown when loading data failed.
export default function ErrorState({
  title = 'Something went wrong',
  message = 'The data could not be loaded. Check your connection and try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center px-gutter py-12 text-center">
      <CircleAlert size={24} className="text-danger" aria-hidden />
      <p className="mt-3 text-sm font-semibold text-heading">{title}</p>
      <p className="mt-1 text-xs text-muted">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  )
}
