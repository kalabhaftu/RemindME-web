'use client'

import { useState, type Ref } from 'react'
import { Button, Datepicker, Timepicker } from 'material/react'
import { joinLocalDateTime, splitLocalDateTime } from '@/lib/date-time-local'
import { symbolMarkup } from '@/components/dashboard-icons'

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
  dateVariant = 'docked',
  className,
}: M3DateTimeFieldProps) {
  const [timeOpen, setTimeOpen] = useState(false)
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
        <Datepicker
          id={`${id}-date`}
          className="w-full"
          variant={dateVariant}
          label="Date"
          value={parts.date}
          required={required}
          disabled={disabled}
          onChange={(event) => updateDate(event.detail.value)}
        />
        <div className="grid gap-1">
          <Button
            id={`${id}-time`}
            type="button"
            variant="outlined"
            disabled={disabled}
            icon={symbolMarkup('schedule', 18)}
            ariaLabel={`Time: ${parts.time || '00:00'}`}
            onClick={() => setTimeOpen(true)}
          >
            {parts.time || 'Select time'}
          </Button>
          <Timepicker
            open={timeOpen}
            label="Time"
            value={parts.time || '09:00'}
            required={required}
            disabled={disabled}
            onConfirm={(event) => {
              setTimeOpen(false)
              updateTime(event.detail.value)
            }}
            onClose={() => setTimeOpen(false)}
          />
        </div>
      </div>
      {error && <p id={`${id}-error`} className="m3-text-field-error" role="alert">{error}</p>}
    </fieldset>
  )
}
