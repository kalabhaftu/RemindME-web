import { useId } from 'react'
import { M3MenuSelectField } from '@/components/ui/M3MenuSelectField'

type Option = {
  value: string
  label: string
}

type CustomSelectProps = {
  value: string
  onChange: (value: string) => void
  options: Option[]
  label: string
  placeholder?: string
  className?: string
  id?: string
  disabled?: boolean
}

export function CustomSelect({
  value,
  onChange,
  options,
  label,
  placeholder,
  className = '',
  id,
  disabled = false,
}: CustomSelectProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId

  return (
    <span className={`block ${className}`}>
      <M3MenuSelectField
        id={controlId}
        label={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        options={[
          ...(placeholder ? [{ value: '', label: placeholder, disabled: true }] : []),
          ...options,
        ]}
      />
    </span>
  )
}
