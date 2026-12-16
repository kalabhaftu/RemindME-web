'use client'

import type { Ref } from 'react'
import { joinLocalDateTime, splitLocalDateTime } from '@/lib/date-time-local'
import { M3DateField } from './M3DateField'
import { M3TimeField } from './M3TimeField'

type M3DateTimeFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  error?: string
  focusRef?: Ref<HTMLFieldSetElement>
  dateVariant?: 'docked' | 'modal' | 'modal-input' | 'fullscreen'
  className?: string
}

export function M3DateTimeField({
  id,
  label,
  value,
  onChange,
  required = false,
  disabled = false,
  error,
  focusRef,
  dateVariant,
  className,
}: M3DateTimeFieldProps) {
  const parts = splitLocalDateTime(value)

  const updateDate = (date: string) => {
    onChange(joinLocalDateTime(date, parts.time))
  }

  const updateTime = (time: string) => {
    onChange(joinLocalDateTime(parts.date, time))
  }

  return (
    <fieldset ref={focusRef} tabIndex={-1} className={`m3-date-time-fieldset grid min-w-0 gap-2 ${className ?? ''}`.trim()} disabled={disabled} data-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="m3-type-label-large text-on-surface-variant">{label}{required ? ' *' : ''}</legend>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <M3DateField id={`${id}-date`} label="Date" value={parts.date} onChange={updateDate} required={required} disabled={disabled} invalid={Boolean(error)} describedBy={error ? `${id}-error` : undefined} descriptionText={error} variant={dateVariant} />
        <M3TimeField id={`${id}-time`} label="Time" value={parts.time} onChange={updateTime} required={required} disabled={disabled} invalid={Boolean(error)} describedBy={error ? `${id}-error` : undefined} error={error} />
      </div>
      {error && <p id={`${id}-error`} className="m3-text-field-error" role="alert">{error}</p>}
    </fieldset>
  )
}
