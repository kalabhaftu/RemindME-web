import { useRef, type HTMLAttributes, type ReactNode } from 'react'
import { ChevronDown } from '@/components/ui/MaterialIcons'
import { useInteractiveSpringValue } from '@/components/ui/useInteractiveSpringValue'
import { cn } from '@/lib/cn'

export interface M3DisclosureProps extends HTMLAttributes<HTMLDetailsElement> {
  summary: string
  children: ReactNode
}

/** Native, keyboard-operable disclosure with shared M3 shape and state layers. */
export function M3Disclosure({ summary, children, className, ...props }: M3DisclosureProps) {
  const elementRef = useRef<HTMLDetailsElement>(null)
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-disclosure-chevron-rotation',
    unit: 'deg',
    initialValue: (element) => element.open ? 180 : 0,
    targetValue: (element) => element.open ? 180 : 0,
    observeAttributes: ['open'],
  })

  return (
    <details {...props} ref={elementRef} className={cn('m3-disclosure', className)}>
      <summary className="m3-disclosure-trigger m3-interactive-card m3-type-label-large-emphasized">
        <span>{summary}</span>
        <ChevronDown className="m3-disclosure-chevron" size={20} aria-hidden="true" />
      </summary>
      <div className="m3-disclosure-content">{children}</div>
    </details>
  )
}
