import { CalendarClock } from 'lucide-react'

interface EmptyStateProps {
  kind?: 'templates' | 'notifications'
  title?: string
  message: string
}

export function EmptyState({ kind = 'notifications', title, message }: EmptyStateProps) {
  const Icon = kind === 'templates' ? null : CalendarClock

  return (
    <div className="m3-empty-state" role="status">
      {Icon && <span className="m3-empty-state-icon" aria-hidden="true"><Icon size={30} strokeWidth={1.7} /></span>}
      {title && <h2>{title}</h2>}
      <p>{message}</p>
    </div>
  )
}
