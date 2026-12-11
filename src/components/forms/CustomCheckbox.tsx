import { useId } from 'react'
import { Check } from '@/components/ui/MaterialIcons'

type CustomCheckboxProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  className?: string
  id?: string
  disabled?: boolean
}

export function CustomCheckbox({ checked, onChange, label, className = '', id, disabled = false }: CustomCheckboxProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId

  return (
    <label htmlFor={controlId} className={`m3-checkbox inline-flex min-h-12 items-center gap-3 ${className}`}>
      <input
        id={controlId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only m3-checkbox-input"
      />
      <span
        aria-hidden="true"
        className="m3-checkbox-indicator"
      >
        {checked && <Check size={14} strokeWidth={2.7} />}
      </span>
      {label && <span className="m3-checkbox-label m3-type-body-medium select-none">{label}</span>}
    </label>
  )
}
