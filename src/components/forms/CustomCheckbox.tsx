import { useId } from 'react'
import { Check } from 'lucide-react'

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
    <label htmlFor={controlId} className={`inline-flex min-h-11 items-center gap-3 ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${className}`}>
      <input
        id={controlId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="grid h-5 w-5 flex-none place-items-center rounded-md border border-outline bg-surface-container-lowest text-on-primary transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
      >
        {checked && <Check size={14} strokeWidth={2.7} />}
      </span>
      {label && <span className="select-none text-sm text-on-surface">{label}</span>}
    </label>
  )
}
