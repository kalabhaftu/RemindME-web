'use client'

import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface M3TabOption<Value extends string> {
  value: Value
  label: ReactNode
  disabled?: boolean
}

export interface M3TabsProps<Value extends string> {
  value: Value
  options: readonly M3TabOption<Value>[]
  onChange: (value: Value) => void
  /** Name announced by assistive technology for the tab list. */
  'aria-label': string
  idPrefix: string
  className?: string
}

export function M3Tabs<Value extends string>({
  value,
  options,
  onChange,
  'aria-label': ariaLabel,
  idPrefix,
  className,
}: M3TabsProps<Value>) {
  const tabRefs = useRef(new Map<Value, HTMLButtonElement>())

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: Value) => {
    const enabled = options.filter((option) => !option.disabled)
    const currentIndex = enabled.findIndex((option) => option.value === current)
    if (currentIndex < 0) return

    const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? enabled.length - 1
        : event.key === 'ArrowRight'
          ? (currentIndex + direction + enabled.length) % enabled.length
          : event.key === 'ArrowLeft'
            ? (currentIndex - direction + enabled.length) % enabled.length
            : -1
    const next = enabled[nextIndex]
    if (!next) return

    event.preventDefault()
    onChange(next.value)
    tabRefs.current.get(next.value)?.focus()
  }

  return (
    <div className={cn('m3-tabs', className)} role="tablist" aria-label={ariaLabel} aria-orientation="horizontal">
      {options.map((option) => {
        const selected = option.value === value
        const tabId = `${idPrefix}-tab-${option.value}`
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) tabRefs.current.set(option.value, element)
              else tabRefs.current.delete(option.value)
            }}
            id={tabId}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${option.value}`}
            tabIndex={selected ? 0 : -1}
            disabled={option.disabled}
            className="m3-tab"
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, option.value)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
