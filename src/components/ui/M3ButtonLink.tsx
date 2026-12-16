import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { M3_BUTTON_VARIANT_CLASS, type M3ButtonShape, type M3ButtonSize, type M3ButtonVariant } from './button-variants'

type M3ButtonLinkProps = Omit<ComponentProps<typeof Link>, 'children'> & {
  children: ReactNode
  variant?: M3ButtonVariant
  size?: M3ButtonSize
  shape?: M3ButtonShape
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

/** Shared M3 button presentation for navigation that must remain a real link. */
export function M3ButtonLink({
  children,
  className,
  variant = 'filled',
  size,
  shape,
  leadingIcon,
  trailingIcon,
  ...props
}: M3ButtonLinkProps) {
  return (
    <Link
      {...props}
      data-size={size}
      data-shape={shape}
      className={cn('m3-button', M3_BUTTON_VARIANT_CLASS[variant], className)}
    >
      {leadingIcon && <span aria-hidden="true" className="m3-button-icon inline-grid place-items-center">{leadingIcon}</span>}
      {children}
      {trailingIcon && <span aria-hidden="true" className="m3-button-icon inline-grid place-items-center">{trailingIcon}</span>}
    </Link>
  )
}

type M3IconButtonLinkProps = Omit<ComponentProps<typeof Link>, 'children'> & {
  children: ReactNode
  'aria-label': string
  size?: M3ButtonSize
  width?: 'narrow' | 'uniform' | 'wide'
  shape?: M3ButtonShape
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined'
}

/** Shared M3 icon-button presentation for icon-only navigation links. */
export function M3IconButtonLink({
  children,
  className,
  size,
  width,
  shape,
  variant,
  ...props
}: M3IconButtonLinkProps) {
  return (
    <Link
      {...props}
      data-size={size}
      data-width={width}
      data-shape={shape}
      data-variant={variant}
      className={cn('m3-icon-button', className)}
    >
      <span aria-hidden="true" className="m3-icon-button-content inline-grid place-items-center">{children}</span>
    </Link>
  )
}
