type StatCardProps = {
  label: string
  value: number | string
}

// One number with a label, like "Total Submissions 128" on a dashboard.
export default function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="rounded-card border border-line bg-surface p-card shadow-card">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 text-2xl font-bold text-heading">{value}</p>
    </div>
  )
}
