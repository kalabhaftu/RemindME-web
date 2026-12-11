'use client'

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type M3ButtonVariant = 'elevated' | 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'
export type M3ButtonToggleVariant = 'elevated' | 'filled' | 'tonal' | 'outlined'
export type M3ButtonSize = 'xs' | 's' | 'm' | 'l' | 'xl'
export type M3ButtonShape = 'round' | 'square'
export interface M3ButtonToggleState {
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
}

type M3ButtonBaseProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> & {
  /** M3 Expressive container height. The 32px and 40px sizes extend their hit area to 48px. */
  size?: M3ButtonSize
  /** Expressive round/square shape; toggles invert their resting shape and all sizes morph when pressed. */
  shape?: M3ButtonShape
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

export type M3ButtonProps = M3ButtonBaseProps & (
  | { variant?: M3ButtonVariant; toggle?: never; 'aria-pressed'?: never }
  | { variant?: M3ButtonToggleVariant; toggle?: M3ButtonToggleState; 'aria-pressed'?: boolean }
)

const variantClass: Record<M3ButtonVariant, string> = {
  elevated: 'm3-button-elevated',
  filled: '',
  tonal: 'm3-button-tonal',
  outlined: 'm3-button-outlined',
  text: 'm3-button-text',
  danger: 'm3-button-danger',
}

export const M3Button = forwardRef<HTMLButtonElement, M3ButtonProps>(function M3Button(
  { variant = 'filled', size = 's', shape = 'round', toggle, onClick, 'aria-pressed': ariaPressed, leadingIcon, trailingIcon, className, type = 'button', children, ...props },
  ref,
) {
  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>['onClick'] = (event) => {
    onClick?.(event)
    if (!event.defaultPrevented && toggle) toggle.onPressedChange(!toggle.pressed)
  }

  return (
    <button ref={ref} type={type} data-size={size} data-shape={shape} data-toggle={toggle || ariaPressed !== undefined ? 'true' : undefined} aria-pressed={toggle?.pressed ?? ariaPressed} onClick={handleClick} className={cn('m3-button', variantClass[variant], className)} {...props}>
      {leadingIcon && <span aria-hidden="true" className="m3-button-icon inline-grid place-items-center">{leadingIcon}</span>}
      {children}
      {trailingIcon && <span aria-hidden="true" className="m3-button-icon inline-grid place-items-center">{trailingIcon}</span>}
    </button>
  )
})

export interface M3IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** A visible text alternative for the icon-only control. */
  'aria-label': string
  size?: M3ButtonSize
  width?: 'narrow' | 'uniform' | 'wide'
  shape?: M3ButtonShape
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined'
  toggle?: M3ButtonToggleState
}

export const M3IconButton = forwardRef<HTMLButtonElement, M3IconButtonProps>(function M3IconButton(
  { className, type = 'button', children, size = 's', width = 'uniform', shape = 'round', variant = 'standard', toggle, onClick, 'aria-pressed': ariaPressed, ...props },
  ref,
) {
  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>['onClick'] = (event) => {
    onClick?.(event)
    if (!event.defaultPrevented && toggle) toggle.onPressedChange(!toggle.pressed)
  }

  return (
    <button ref={ref} type={type} data-size={size} data-width={width} data-shape={shape} data-variant={variant} data-toggle={toggle || ariaPressed !== undefined ? 'true' : undefined} aria-pressed={toggle?.pressed ?? ariaPressed} onClick={handleClick} className={cn('m3-icon-button', className)} {...props}>
      <span aria-hidden="true" className="m3-icon-button-content inline-grid place-items-center">{children}</span>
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
