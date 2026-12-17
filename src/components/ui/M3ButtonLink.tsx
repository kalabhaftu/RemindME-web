'use client'

import Link from 'next/link'
import { useRef, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { M3_BUTTON_VARIANT_CLASS, type M3ButtonShape, type M3ButtonSize, type M3ButtonVariant } from './button-variants'
import { cssLengthPixels, useInteractiveSpringValue } from './useInteractiveSpringValue'

const BUTTON_LINK_OBSERVED_ATTRIBUTES = ['data-size', 'data-shape', 'aria-pressed'] as const

function initialPressScale() {
  return 1
}

function buttonLinkPressScale(element: HTMLElement) {
  return element.matches(':active') ? 0.97 : 1
}

function iconButtonLinkPressScale(element: HTMLElement) {
  return element.matches(':active') ? 0.94 : 1
}

function referenceSize(element: HTMLElement) {
  return Math.min(element.offsetWidth, element.offsetHeight)
    || Math.min(element.getBoundingClientRect().width, element.getBoundingClientRect().height)
}

function tokenPixels(element: HTMLElement, token: string) {
  const root = getComputedStyle(document.documentElement)
  const style = getComputedStyle(element)
  const localValue = style.getPropertyValue(token).trim()
  const value = localValue || root.getPropertyValue(token).trim()
  return cssLengthPixels(value, referenceSize(element), Number.parseFloat(root.fontSize) || 16)
}

function initialButtonLinkRadius(element: HTMLAnchorElement) {
  const root = getComputedStyle(document.documentElement)
  return cssLengthPixels(
    getComputedStyle(element).borderTopLeftRadius,
    referenceSize(element),
    Number.parseFloat(root.fontSize) || 16,
  )
}

function buttonLinkTargetRadius(element: HTMLAnchorElement) {
  const size = element.dataset.size ?? 's'
  const shape = element.dataset.shape ?? 'round'
  const selected = element.getAttribute('aria-pressed') === 'true'
  if (element.matches(':active')) return tokenPixels(element, `--m3-button-pressed-radius-${size}`)
  if ((shape === 'round') !== selected) return referenceSize(element) / 2
  return tokenPixels(element, '--m3-button-square-radius')
}

function initialIconButtonLinkRadius(element: HTMLAnchorElement) {
  const root = getComputedStyle(document.documentElement)
  return cssLengthPixels(
    getComputedStyle(element, '::before').borderTopLeftRadius,
    referenceSize(element),
    Number.parseFloat(root.fontSize) || 16,
  )
}

function iconButtonLinkTargetRadius(element: HTMLAnchorElement) {
  const shape = element.dataset.shape ?? 'round'
  const selected = element.getAttribute('aria-pressed') === 'true'
  if (element.matches(':active')) return tokenPixels(element, '--m3-icon-button-pressed-shape')
  if ((shape === 'round') !== selected) return referenceSize(element) / 2
  return tokenPixels(element, '--m3-icon-button-square-shape')
}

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
  const elementRef = useRef<HTMLAnchorElement>(null)
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-button-press-scale',
    initialValue: initialPressScale,
    targetValue: buttonLinkPressScale,
  })
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-button-spring-radius',
    initialValue: initialButtonLinkRadius,
    targetValue: buttonLinkTargetRadius,
    observeAttributes: BUTTON_LINK_OBSERVED_ATTRIBUTES,
  })

  return (
    <Link
      {...props}
      ref={elementRef}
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
  const elementRef = useRef<HTMLAnchorElement>(null)
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-icon-button-press-scale',
    initialValue: initialPressScale,
    targetValue: iconButtonLinkPressScale,
  })
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-icon-button-spring-radius',
    initialValue: initialIconButtonLinkRadius,
    targetValue: iconButtonLinkTargetRadius,
    observeAttributes: BUTTON_LINK_OBSERVED_ATTRIBUTES,
  })

  return (
    <Link
      {...props}
      ref={elementRef}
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
