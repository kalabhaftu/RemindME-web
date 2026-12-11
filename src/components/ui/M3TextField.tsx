import type { InputHTMLAttributes, ReactNode, Ref, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type M3TextFieldCommon = {
  id: string
  label: string
  supportingText?: string
  error?: string
  required?: boolean
  disabled?: boolean
  'aria-describedby'?: string
  leadingIcon?: ReactNode
  trailingContent?: ReactNode
  wrapperClassName?: string
  controlClassName?: string
  inputRef?: Ref<HTMLInputElement>
}

type M3InputFieldProps = M3TextFieldCommon & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className' | 'required' | 'disabled' | 'aria-invalid' | 'aria-describedby'> & {
  as?: 'input'
}

type M3TextareaFieldProps = M3TextFieldCommon & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className' | 'required' | 'disabled' | 'aria-invalid' | 'aria-describedby'> & {
  as: 'textarea'
}

export type M3TextFieldProps = M3InputFieldProps | M3TextareaFieldProps

/** Native M3 text field with linked label, supporting text, and error semantics. */
export function M3TextField(props: M3TextFieldProps) {
  const {
    id,
    label,
    supportingText,
    error,
    wrapperClassName,
    controlClassName,
    required,
    disabled,
    'aria-describedby': describedBy,
    leadingIcon,
    trailingContent,
    inputRef,
    placeholder,
    ...controlProps
  } = props
  const messageId = `${id}-supporting-text`
  const errorId = `${id}-error-text`
  const helpIds = [describedBy, supportingText && !error ? messageId : undefined, error ? errorId : undefined].filter(Boolean).join(' ') || undefined
  const className = cn(
    'm3-field m3-text-field-control m3-type-body-large w-full text-on-surface',
    controlClassName,
  )

  return (
    <div className={cn('m3-text-field grid min-w-0 gap-2', wrapperClassName)} data-has-placeholder={placeholder ? 'true' : undefined}>
      <div className="m3-text-field-control-wrap">
        <label htmlFor={id} className={cn('m3-text-field-label m3-type-label-large text-on-surface-variant', leadingIcon && 'm3-text-field-label-leading')}>
          {label}{required && <span aria-hidden="true"> *</span>}
        </label>
        {leadingIcon && <span className="m3-text-field-leading" aria-hidden="true">{leadingIcon}</span>}
        {props.as === 'textarea' ? (
          <textarea
            {...controlProps as TextareaHTMLAttributes<HTMLTextAreaElement>}
            id={id}
            required={required}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={helpIds}
            placeholder={placeholder ?? ' '}
            className={cn(className, 'resize-y')}
          />
        ) : (
          <input
            {...controlProps as InputHTMLAttributes<HTMLInputElement>}
            ref={inputRef}
            id={id}
            required={required}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={helpIds}
            placeholder={placeholder ?? ' '}
            className={className}
          />
        )}
        {trailingContent && <span className="m3-text-field-trailing">{trailingContent}</span>}
      </div>
      {supportingText && !error && <p id={messageId} className="m3-text-field-supporting">{supportingText}</p>}
      {error && <p id={errorId} className="m3-text-field-error" role="alert">{error}</p>}
    </div>
  )
}
