import type { HTMLAttributes, ReactNode } from 'react'
import { ChevronDown } from '@/components/ui/MaterialIcons'
import { cn } from '@/lib/cn'

export interface M3DisclosureProps extends HTMLAttributes<HTMLDetailsElement> {
  summary: string
  children: ReactNode
}

/** Native, keyboard-operable disclosure with shared M3 shape and state layers. */
export function M3Disclosure({ summary, children, className, ...props }: M3DisclosureProps) {
  return (
    <details {...props} className={cn('m3-disclosure', className)}>
      <summary className="m3-disclosure-trigger m3-interactive-card m3-type-label-large-emphasized">
        <span>{summary}</span>
        <ChevronDown className="m3-disclosure-chevron" size={20} aria-hidden="true" />
      </summary>
      <div className="m3-disclosure-content">{children}</div>
    </details>
  )
}
