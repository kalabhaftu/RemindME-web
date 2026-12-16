'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Timepicker } from 'material/react'
import type { TimepickerElement } from 'material/elements'
import { MaterialSymbol } from './MaterialSymbol'
import { APP_LOCALE, formatLocalTime, getLocaleTimeFormat } from '@/lib/date-time-local'

type M3TimeFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  error?: string
  variant?: 'inline' | 'modal' | 'modal-input'
  className?: string
}

function syncTimePickerValidation(
  picker: TimepickerElement | null,
  id: string,
  invalid: boolean,
  describedBy: string | undefined,
  error: string | undefined,
) {
  const shadow = picker?.shadowRoot
  if (!shadow) return

  const descriptionId = `${id}-picker-description`
  const referencedDescriptions = (describedBy ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((referenceId) => document.getElementById(referenceId)?.textContent?.trim())
    .filter((text): text is string => Boolean(text))
  const descriptionText = [...new Set([error?.trim(), ...referencedDescriptions].filter((text): text is string => Boolean(text)))].join(' ')
  let description = shadow.getElementById(descriptionId)

  if (descriptionText) {
    if (!description) {
      const style = document.createElement('style')
      style.dataset.m3TimeDescriptionStyle = ''
      style.textContent = '[data-m3-time-description]{position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;white-space:nowrap!important;border:0!important}'
      if (!shadow.querySelector('[data-m3-time-description-style]')) shadow.append(style)

      description = document.createElement('span')
      description.id = descriptionId
      description.dataset.m3TimeDescription = ''
      shadow.append(description)
    }
    if (description.textContent !== descriptionText) description.textContent = descriptionText
  } else {
    description?.remove()
  }

  const controlSelector = [
    '[role="spinbutton"]',
    'input[type="number"][data-type]',
  ].join(', ')
  const validationTargets = [
    ...shadow.querySelectorAll<HTMLElement>(controlSelector),
    ...shadow.querySelectorAll<HTMLElement>(
      '.mtrl-time-picker__dialog[role="group"], .mtrl-time-picker__inline[role="group"], .mtrl-time-picker__selectors[role="radiogroup"], .mtrl-time-picker__period[role="radiogroup"]',
    ),
  ]
  validationTargets.forEach((target) => {
    if (invalid) target.setAttribute('aria-invalid', 'true')
    else target.removeAttribute('aria-invalid')

    if (descriptionText) target.setAttribute('aria-describedby', descriptionId)
    else target.removeAttribute('aria-describedby')
  })
}

export function M3TimeField({ id, label, value, onChange, required = false, disabled = false, invalid = false, describedBy, error, variant = 'inline', className }: M3TimeFieldProps) {
  const [open, setOpen] = useState(false)
  const pickerRef = useRef<TimepickerElement>(null)
  const handleClose = useCallback(() => setOpen(false), [])
  const timeFormat = getLocaleTimeFormat(APP_LOCALE)

  useLayoutEffect(() => {
    const picker = pickerRef.current
    const shadow = picker?.shadowRoot
    if (!shadow) return

    const synchronize = () => syncTimePickerValidation(picker, id, invalid, describedBy, error)
    synchronize()
    const observer = new MutationObserver(synchronize)
    observer.observe(shadow, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [describedBy, error, id, invalid, variant])

  if (variant === 'inline') {
    return (
      <fieldset
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={`m3-time-picker-inline-wrapper ${className ?? ''}`.trim()}
      >
        <legend className="sr-only">{label}</legend>
        <Timepicker
          ref={pickerRef}
          className="m3-time-picker-host m3-time-picker-inline"
          ariaLabel={label}
          value={value}
          format={timeFormat}
          type="scroll"
          inline
          required={required}
          disabled={disabled}
          onChange={(event) => onChange(event.detail.value)}
        />
      </fieldset>
    )
  }

  return (
    <div className={className}>
      <button
        id={id}
        type="button"
        className="m3-field m3-time-field-trigger flex w-full items-center justify-between gap-3 px-4 text-left text-on-surface"
        aria-label={`${label}: ${formatLocalTime(value, APP_LOCALE)}. Change time`}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <span>{formatLocalTime(value, APP_LOCALE)}</span>
        <MaterialSymbol name="schedule" ariaHidden="true" />
      </button>
      <Timepicker
        ref={pickerRef}
        className="m3-time-picker-host"
        label={label}
        ariaLabel={label}
        value={value}
        format={timeFormat}
        type={variant === 'modal-input' ? 'input' : 'dial'}
        required={required}
        open={open}
        disabled={disabled}
        onChange={(event) => onChange(event.detail.value)}
        onClose={handleClose}
      />
    </div>
  )
}
