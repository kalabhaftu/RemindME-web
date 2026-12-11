'use client'

import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { Datepicker } from 'material/react'
import type { DatepickerElement } from 'material/elements'
import { APP_LOCALE } from '@/lib/date-time-local'
import { mergeDateFieldDescriptionIds } from '@/lib/date-field-description'

type M3DateFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  min?: string
  max?: string
  supportingText?: string
  error?: string
  invalid?: boolean
  describedBy?: string
  variant?: 'docked' | 'modal' | 'modal-input' | 'fullscreen'
  className?: string
}

const COMPACT_DATE_QUERY = '(max-width: 599px)'

function subscribeToCompactViewport(onChange: () => void) {
  const media = window.matchMedia(COMPACT_DATE_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getIsCompactDateViewport() {
  return window.matchMedia(COMPACT_DATE_QUERY).matches
}

function getServerDateViewport() {
  return false
}

export function M3DateField({
  id,
  label,
  value,
  onChange,
  required = false,
  disabled = false,
  min,
  max,
  supportingText,
  error,
  invalid = false,
  describedBy,
  variant,
  className,
}: M3DateFieldProps) {
  const pickerRef = useRef<DatepickerElement>(null)
  const originalDescriptionRef = useRef<string | null | undefined>(undefined)
  const compactViewport = useSyncExternalStore(subscribeToCompactViewport, getIsCompactDateViewport, getServerDateViewport)
  // Compact pickers use the modal variant, which exposes a direct year menu
  // for long-range dates such as birthdays.
  const pickerVariant = variant ?? (compactViewport ? 'modal' : 'docked')

  useLayoutEffect(() => {
    const shadow = pickerRef.current?.shadowRoot
    if (!shadow || shadow.querySelector('[data-m3-date-contrast-fix]')) return

    // The date picker dims selectable days outside the month below readable
    // contrast. Keep those dates readable against the current surface palette.
    const contrastFix = document.createElement('style')
    contrastFix.dataset.m3DateContrastFix = ''
    contrastFix.textContent = '.mtrl-datepicker__day--outside { color: var(--mtrl-sys-color-on-surface) !important; }'
    shadow.append(contrastFix)

    return () => contrastFix.remove()
  }, [])

  useLayoutEffect(() => {
    const input = pickerRef.current?.shadowRoot?.querySelector<HTMLInputElement>('.mtrl-datepicker__input')
    if (!input) return
    if (invalid || error) input.setAttribute('aria-invalid', 'true')
    else input.removeAttribute('aria-invalid')
    if (originalDescriptionRef.current === undefined) originalDescriptionRef.current = input.getAttribute('aria-describedby')
    const description = mergeDateFieldDescriptionIds(originalDescriptionRef.current, describedBy, error ? `${id}-error` : undefined)
    if (description) input.setAttribute('aria-describedby', description)
    else input.removeAttribute('aria-describedby')
  }, [describedBy, error, id, invalid, value])

  return (
    <div className="grid min-w-0 gap-1">
      <Datepicker
        ref={pickerRef}
        id={id}
        className={`m3-datepicker-field ${className ?? ''}`.trim()}
        label={label}
        value={value}
        required={required}
        disabled={disabled}
        min={min}
        max={max}
        supportingText={supportingText}
        variant={pickerVariant}
        locale={APP_LOCALE}
        onChange={(event) => onChange(event.detail.value)}
      />
      {error && <p id={`${id}-error`} className="m3-text-field-error" role="alert">{error}</p>}
    </div>
  )
}
