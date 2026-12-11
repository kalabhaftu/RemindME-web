import { useId, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from '@/components/ui/MaterialIcons'
import { cn } from '@/lib/cn'

type M3SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement>

/** A consistently styled native select that retains platform picker behavior. */
export function M3SelectField({ className = '', id, children, ...props }: M3SelectFieldProps) {
  const generatedId = useId()

  return (
    <span className="m3-select-field-wrap relative block w-full">
      <select
        {...props}
        id={id ?? generatedId}
        className={cn(
          'm3-field m3-type-body-large w-full appearance-none px-4 py-3 pe-11 text-on-surface disabled:cursor-not-allowed',
          className,
        )}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        strokeWidth={1.9}
        aria-hidden="true"
        className="m3-select-chevron pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
      />
    </span>
  )
}
