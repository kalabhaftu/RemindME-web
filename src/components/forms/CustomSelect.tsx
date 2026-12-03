import { useId } from 'react'
import { ChevronDown } from 'lucide-react'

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
    <span className={`relative block ${className}`}>
      <select
        id={controlId}
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="m3-field w-full appearance-none px-4 py-3 pr-11 text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown
        size={18}
        strokeWidth={1.9}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
      />
    </span>
  )
}
