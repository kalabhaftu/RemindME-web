import { cn } from '@/lib/cn'

export function TagPill({
  children,
  color,
  className,
}: {
  children: React.ReactNode
  color?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'm3-tag-pill inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap',
        className
      )}
      style={{ '--tag-color': color ?? 'var(--m3-secondary-container)' } as React.CSSProperties}
    >
      {children}
    </span>
  )
}
