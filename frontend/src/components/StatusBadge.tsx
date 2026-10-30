import { submissionStatusLabels, type SubmissionStatus } from '../types/index.ts'

// The colors come from the theme in src/index.css (--color-review, --color-review-soft, ...).
const statusStyles: Record<SubmissionStatus, string> = {
  DRAFT: 'border-draft-line bg-draft-soft text-draft',
  SUBMITTED: 'border-review-line bg-review-soft text-review',
  NEED_REVISION: 'border-revision-line bg-revision-soft text-revision',
  VERIFIED: 'border-verified-line bg-verified-soft text-verified',
  REVOKED: 'border-revoked-line bg-revoked-soft text-revoked',
}

// A colored pill showing a submission's state, e.g. <StatusBadge status="SUBMITTED" /> shows "In Review".
export default function StatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span
      className={`inline-block min-w-24 whitespace-nowrap rounded-full border px-2.5 py-1 text-center text-2xs font-medium ${statusStyles[status]}`}
    >
      {submissionStatusLabels[status]}
    </span>
  )
}
