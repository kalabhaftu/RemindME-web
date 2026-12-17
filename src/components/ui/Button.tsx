'use client'

import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ForwardedRef, type ReactNode, type RefObject } from 'react'
import { cn } from '@/lib/cn'
import { MOTION_SPRINGS, PhysicsSpring, type MotionScheme } from '@/lib/design/motion'
import { useMotionPreference } from '@/lib/design/use-motion-preference'
import { M3_BUTTON_VARIANT_CLASS, type M3ButtonShape, type M3ButtonSize, type M3ButtonToggleVariant, type M3ButtonVariant } from './button-variants'
import { useInteractiveSpringValue } from './useInteractiveSpringValue'

export type { M3ButtonShape, M3ButtonSize, M3ButtonToggleVariant, M3ButtonVariant } from './button-variants'

type ShapeSpringKind = 'button' | 'icon-button'

function initialPressScale() {
  return 1
}

function buttonPressScale(element: HTMLElement) {
  return element.matches(':active') && !element.hasAttribute('disabled') ? 0.97 : 1
}

function iconButtonPressScale(element: HTMLElement) {
  return element.matches(':active') && !element.hasAttribute('disabled') ? 0.94 : 1
}

function cssLengthInPixels(value: string, rootFontSize: number, referenceSize: number) {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return 0
  if (value.trim().endsWith('rem')) return parsed * rootFontSize
  if (value.trim().endsWith('em')) return parsed * rootFontSize
  if (value.trim().endsWith('%')) return (parsed / 100) * referenceSize
  return parsed
}

function shapeCornerToken(kind: ShapeSpringKind, size: string, pressed: boolean) {
  if (kind === 'button') {
    if (pressed) return `--m3-button-pressed-radius-${size}`
    const corner = { xs: 'medium', s: 'medium', m: 'large', l: 'extra-large', xl: 'extra-large' }[size] ?? 'medium'
    return `--m3-shape-corner-${corner}`
  }

  if (pressed) {
    const corner = { xs: 'small', s: 'small', m: 'medium', l: 'large', xl: 'large' }[size] ?? 'small'
    return `--m3-shape-corner-${corner}`
  }
  const corner = { xs: 'medium', s: 'medium', m: 'large', l: 'extra-large', xl: 'extra-large' }[size] ?? 'medium'
  return `--m3-shape-corner-${corner}`
}

function shapeReferenceSize(element: HTMLButtonElement, kind: ShapeSpringKind) {
  if (kind === 'icon-button') {
    const shape = getComputedStyle(element, '::before')
    const width = Number.parseFloat(shape.width)
    const height = Number.parseFloat(shape.height)
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return Math.min(width, height)
    }
  }

  const layoutWidth = element.offsetWidth
  const layoutHeight = element.offsetHeight
  if (layoutWidth > 0 && layoutHeight > 0) return Math.min(layoutWidth, layoutHeight)

  const rect = element.getBoundingClientRect()
  return Math.min(rect.width, rect.height)
}

function buttonTargetRadius(element: HTMLButtonElement, kind: ShapeSpringKind) {
  const minDimension = shapeReferenceSize(element, kind)
  const roundRadius = minDimension / 2
  const isPressed = element.matches(':active') && !element.disabled
  const selected = element.getAttribute('aria-pressed') === 'true'
  const size = element.dataset.size ?? 's'
  const rootStyle = getComputedStyle(document.documentElement)
  const rootFontSize = Number.parseFloat(rootStyle.fontSize) || 16
  if (kind === 'button' && isPressed) {
    return cssLengthInPixels(rootStyle.getPropertyValue(`--m3-button-pressed-radius-${size}`).trim(), rootFontSize, minDimension)
  }
  if (kind === 'icon-button' && isPressed) {
    const token = shapeCornerToken(kind, size, true)
    return cssLengthInPixels(rootStyle.getPropertyValue(token).trim(), rootFontSize, minDimension)
  }

  const round = (element.dataset.shape ?? 'round') === 'round'
  const normalRound = round !== selected
  if (normalRound) return roundRadius

  const token = shapeCornerToken(kind, size, false)
  return cssLengthInPixels(rootStyle.getPropertyValue(token).trim(), rootFontSize, minDimension)
}

function useButtonShapeSpring(
  elementRef: RefObject<HTMLButtonElement | null>,
  kind: ShapeSpringKind,
  scheme: MotionScheme,
  reduced: boolean,
) {
  const springRef = useRef<PhysicsSpring | null>(null)
  const preferencesRef = useRef({ scheme, reduced })

  useLayoutEffect(() => {
    preferencesRef.current = { scheme, reduced }
  }, [reduced, scheme])

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!element) return

    const variable = kind === 'button' ? '--m3-button-spring-radius' : '--m3-icon-button-spring-radius'
    const initialStyle = kind === 'icon-button' ? getComputedStyle(element, '::before') : getComputedStyle(element)
    const initialRadius = cssLengthInPixels(
      initialStyle.borderTopLeftRadius,
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
      shapeReferenceSize(element, kind),
    )
    const spring = new PhysicsSpring([initialRadius], MOTION_SPRINGS[preferencesRef.current.scheme].fast.spatial)
    springRef.current = spring
    element.style.setProperty(variable, `${initialRadius}px`)

    let animationFrame = 0
    let targetFrame = 0
    let lastTime: number | undefined
    let running = false
    let activePointerId: number | null = null

    const stopAnimation = () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame)
      animationFrame = 0
      running = false
      lastTime = undefined
    }

    const animate = (time: number) => {
      const deltaSeconds = lastTime === undefined ? 0 : (time - lastTime) / 1000
      lastTime = time
      element.style.setProperty(variable, `${spring.advance(deltaSeconds).position[0]}px`)
      if (spring.isSettled()) {
        element.style.setProperty(variable, `${spring.finish().position[0]}px`)
        animationFrame = 0
        running = false
        lastTime = undefined
        return
      }
      animationFrame = window.requestAnimationFrame(animate)
    }

    const retarget = () => {
      if (targetFrame) window.cancelAnimationFrame(targetFrame)
      targetFrame = 0
      const currentPreferences = preferencesRef.current
      spring.setSpec(MOTION_SPRINGS[currentPreferences.scheme].fast.spatial)
      spring.retarget([buttonTargetRadius(element, kind)])
      if (currentPreferences.reduced) {
        stopAnimation()
        element.style.setProperty(variable, `${spring.finish().position[0]}px`)
      } else if (!running) {
        running = true
        animationFrame = window.requestAnimationFrame(animate)
      }
    }

    const scheduleRetarget = () => {
      if (targetFrame) window.cancelAnimationFrame(targetFrame)
      targetFrame = window.requestAnimationFrame(retarget)
    }

    const scheduleOnPointerDown = (event: PointerEvent) => {
      activePointerId = event.pointerId
      document.addEventListener('pointerup', scheduleOnPointerEnd)
      document.addEventListener('pointercancel', scheduleOnPointerEnd)
      scheduleRetarget()
    }
    const scheduleOnPointerEnd = (event: PointerEvent) => {
      if (activePointerId !== event.pointerId) return
      activePointerId = null
      document.removeEventListener('pointerup', scheduleOnPointerEnd)
      document.removeEventListener('pointercancel', scheduleOnPointerEnd)
      scheduleRetarget()
    }
    const events = ['pointerleave', 'keydown', 'keyup', 'blur'] as const
    events.forEach((event) => element.addEventListener(event, scheduleRetarget))
    element.addEventListener('pointerdown', scheduleOnPointerDown)
    const observer = new MutationObserver(scheduleRetarget)
    observer.observe(element, { attributes: true, attributeFilter: ['aria-pressed', 'disabled', 'data-shape', 'data-size'] })
    const resizeObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(scheduleRetarget)
    resizeObserver?.observe(element)

    return () => {
      stopAnimation()
      if (targetFrame) window.cancelAnimationFrame(targetFrame)
      observer.disconnect()
      resizeObserver?.disconnect()
      events.forEach((event) => element.removeEventListener(event, scheduleRetarget))
      element.removeEventListener('pointerdown', scheduleOnPointerDown)
      document.removeEventListener('pointerup', scheduleOnPointerEnd)
      document.removeEventListener('pointercancel', scheduleOnPointerEnd)
      springRef.current = null
      element.style.removeProperty(variable)
    }
  }, [elementRef, kind])

  useEffect(() => {
    const element = elementRef.current
    const spring = springRef.current
    if (!element || !spring) return

    const variable = kind === 'button' ? '--m3-button-spring-radius' : '--m3-icon-button-spring-radius'
    spring.setSpec(MOTION_SPRINGS[scheme].fast.spatial)
    spring.retarget([buttonTargetRadius(element, kind)])
    if (reduced) {
      element.style.setProperty(variable, `${spring.finish().position[0]}px`)
    }
  }, [elementRef, kind, reduced, scheme])
}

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

export const M3Button = forwardRef<HTMLButtonElement, M3ButtonProps>(function M3Button(
  { variant = 'filled', size = 's', shape = 'round', toggle, onClick, 'aria-pressed': ariaPressed, leadingIcon, trailingIcon, className, type = 'button', children, ...props },
  ref,
) {
  const elementRef = useRef<HTMLButtonElement>(null)
  const setElementRef = useCallback((element: HTMLButtonElement | null) => {
    elementRef.current = element
    assignForwardedRef(ref, element)
  }, [ref])
  const { reduced, scheme } = useMotionPreference()
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-button-press-scale',
    initialValue: initialPressScale,
    targetValue: buttonPressScale,
  })
  useButtonShapeSpring(elementRef, 'button', scheme, reduced)

  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>['onClick'] = (event) => {
    onClick?.(event)
    if (!event.defaultPrevented && toggle) toggle.onPressedChange(!toggle.pressed)
  }

  return (
    <button ref={setElementRef} type={type} data-size={size} data-shape={shape} data-toggle={toggle || ariaPressed !== undefined ? 'true' : undefined} aria-pressed={toggle?.pressed ?? ariaPressed} onClick={handleClick} className={cn('m3-button', M3_BUTTON_VARIANT_CLASS[variant], className)} {...props}>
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

function assignForwardedRef(ref: ForwardedRef<HTMLButtonElement>, element: HTMLButtonElement | null) {
  if (typeof ref === 'function') ref(element)
  else if (ref) ref.current = element
}

export const M3IconButton = forwardRef<HTMLButtonElement, M3IconButtonProps>(function M3IconButton(
  { className, type = 'button', children, size = 's', width = 'uniform', shape = 'round', variant = 'standard', toggle, onClick, 'aria-pressed': ariaPressed, ...props },
  ref,
) {
  const elementRef = useRef<HTMLButtonElement>(null)
  const setElementRef = useCallback((element: HTMLButtonElement | null) => {
    elementRef.current = element
    assignForwardedRef(ref, element)
  }, [ref])
  const { reduced, scheme } = useMotionPreference()
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-icon-button-press-scale',
    initialValue: initialPressScale,
    targetValue: iconButtonPressScale,
  })
  useButtonShapeSpring(elementRef, 'icon-button', scheme, reduced)

  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>['onClick'] = (event) => {
    onClick?.(event)
    if (!event.defaultPrevented && toggle) toggle.onPressedChange(!toggle.pressed)
  }

  return (
    <button ref={setElementRef} type={type} data-size={size} data-width={width} data-shape={shape} data-variant={variant} data-toggle={toggle || ariaPressed !== undefined ? 'true' : undefined} aria-pressed={toggle?.pressed ?? ariaPressed} onClick={handleClick} className={cn('m3-icon-button', className)} {...props}>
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
