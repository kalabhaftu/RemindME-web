import { CalendarClock } from '@/components/ui/MaterialIcons'
import { ExpressiveShape } from '@/components/ui/ExpressiveShape'

interface EmptyStateProps {
  kind?: 'templates' | 'notifications'
  title?: string
  message: string
}

export function EmptyState({ kind = 'notifications', title, message }: EmptyStateProps) {
  const Icon = kind === 'templates' ? null : CalendarClock

  return (
    <div className="m3-empty-state" role="status">
      {Icon && (
        <ExpressiveShape name="softBurst" className="m3-empty-state-icon">
          <Icon size={30} strokeWidth={1.7} />
        </ExpressiveShape>
      )}
      {title && <h2 className="m3-type-title-large-emphasized">{title}</h2>}
      <p>{message}</p>
    </div>
  )
}
