import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

type ButtonProps = {
  children: ReactNode
  variant?: 'primary' | 'secondary'
  icon?: LucideIcon // e.g. icon={Upload}
  to?: string // give a page address to make the button a link
  type?: 'button' | 'submit'
  onClick?: () => void
  disabled?: boolean
  fullWidth?: boolean
}

const variantStyles = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line-strong bg-surface text-body hover:bg-surface-hover',
}

export default function Button({
  children,
  variant = 'primary',
  icon: Icon,
  to,
  type = 'button',
  onClick,
  disabled = false,
  fullWidth = false,
}: ButtonProps) {
  const className = `inline-flex items-center justify-center gap-2 rounded-control px-4 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 ${
    variantStyles[variant]
  } ${fullWidth ? 'w-full' : ''}`

  const content = (
    <>
      {Icon && <Icon size={14} aria-hidden />}
      {children}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    )
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={className}>
      {content}
    </button>
  )
}
