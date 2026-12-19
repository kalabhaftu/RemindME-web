import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

interface EmptyStateProps {
  kind?: 'templates' | 'notifications'
  title?: string
  message: string
}

export function EmptyState({ kind = 'notifications', title, message }: EmptyStateProps) {
  const showIcon = kind !== 'templates'

  return (
    <div className="m3-empty-state" role="status">
      {showIcon && <MaterialSymbol name="event_upcoming" size={32} ariaHidden />}
      {title && <h2 className="m3-type-title-large-emphasized">{title}</h2>}
      <p>{message}</p>
    </div>
  )
}
