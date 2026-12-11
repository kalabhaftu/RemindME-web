import { useId } from 'react'
import { M3SelectField } from '@/components/ui/M3SelectField'

type Option = {
  value: string
  label: string
}

type CustomSelectProps = {
  value: string
  onChange: (value: string) => void
  options: Option[]
  placeholder?: string
  className?: string
  id?: string
  ariaLabel?: string
  disabled?: boolean
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder,
  className = '',
  id,
  ariaLabel,
  disabled = false,
}: CustomSelectProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId

  return (
    <span className={`block ${className}`}>
      <M3SelectField
        id={controlId}
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </M3SelectField>
    </span>
  )
}
