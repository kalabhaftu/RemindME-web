'use client'

import { Select, SelectOption } from 'material/react'
import type { CSSProperties } from 'react'

export type M3MenuSelectOption = {
  value: string
  label: string
  disabled?: boolean
}

type M3MenuSelectFieldProps = {
  id?: string
  label: string
  value: string
  options: M3MenuSelectOption[]
  onValueChange: (value: string) => void
  disabled?: boolean
  className?: string
  name?: string
  required?: boolean
  supportingText?: string
  error?: boolean
}

const expressiveShapeStyle = {
  '--mtrl-sys-shape-corner-extra-small': 'var(--m3-shape-corner-large)',
} as CSSProperties

/** A form-associated Material Select with the Expressive menu surface. */
export function M3MenuSelectField({
  id,
  label,
  value,
  options,
  onValueChange,
  disabled = false,
  className = '',
  name,
  required = false,
  supportingText,
  error = false,
}: M3MenuSelectFieldProps) {
  return (
    <Select
      id={id}
      className={`m3-menu-select-field ${className}`.trim()}
      style={expressiveShapeStyle}
      label={label}
      value={value}
      variant="outlined"
      density="default"
      popupSurface="expressive"
      disabled={disabled}
      name={name}
      required={required}
      supportingText={supportingText}
      error={error}
      onChange={(event) => onValueChange(event.detail.value ?? '')}
    >
      {options.map((option) => (
        <SelectOption key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </SelectOption>
      ))}
    </Select>
  )
}
