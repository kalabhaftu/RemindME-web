'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type M3ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'

export interface M3ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: M3ButtonVariant
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

const variantClass: Record<M3ButtonVariant, string> = {
  filled: '',
  tonal: 'm3-button-tonal',
  outlined: 'm3-button-outlined',
  text: 'm3-button-text',
  danger: 'm3-button-danger',
}

export const M3Button = forwardRef<HTMLButtonElement, M3ButtonProps>(function M3Button(
  { variant = 'filled', leadingIcon, trailingIcon, className, type = 'button', children, ...props },
  ref,
) {
  return (
    <button ref={ref} type={type} className={cn('m3-button', variantClass[variant], className)} {...props}>
      {leadingIcon && <span aria-hidden="true" className="inline-grid place-items-center">{leadingIcon}</span>}
      {children}
      {trailingIcon && <span aria-hidden="true" className="inline-grid place-items-center">{trailingIcon}</span>}
    </button>
  )
})

export interface M3IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** A visible text alternative for the icon-only control. */
  'aria-label': string
}

export const M3IconButton = forwardRef<HTMLButtonElement, M3IconButtonProps>(function M3IconButton(
  { className, type = 'button', children, ...props },
  ref,
) {
  return (
    <button ref={ref} type={type} className={cn('m3-icon-button', className)} {...props}>
      <span aria-hidden="true" className="inline-grid place-items-center">{children}</span>
    </button>
  )
})

export interface M3ButtonGroupOption<Value extends string> {
  value: Value
  label: string
  leadingIcon?: ReactNode
  disabled?: boolean
}

export interface M3ButtonGroupProps<Value extends string> {
  value: Value
  options: readonly M3ButtonGroupOption<Value>[]
  onChange: (value: Value) => void
  /** Name announced by assistive technology for the complete button group. */
  'aria-label': string
  className?: string
  buttonClassName?: string
  size?: 'xs' | 's' | 'm' | 'l' | 'xl'
}

/**
 * A connected M3 Expressive button group. Options remain native toggle
 * buttons so selection, keyboard activation, and tab navigation are explicit.
 */
export function M3ButtonGroup<Value extends string>({
  value,
  options,
  onChange,
  'aria-label': ariaLabel,
  className,
  buttonClassName,
  size = 's',
}: M3ButtonGroupProps<Value>) {
  return (
    <div className={cn('m3-button-group m3-button-group-connected', className)} role="group" aria-label={ariaLabel} data-size={size}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            className={cn('m3-button-group-option', selected && 'm3-button-group-option-selected', buttonClassName)}
            aria-pressed={selected}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
          >
            {option.leadingIcon && <span aria-hidden="true" className="inline-grid place-items-center">{option.leadingIcon}</span>}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
