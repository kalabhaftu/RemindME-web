'use client'

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { MOTION_SPRINGS, PhysicsSpring } from '@/lib/design/motion'
import { useMotionPreference } from '@/lib/design/use-motion-preference'

const NO_OBSERVED_ATTRIBUTES: readonly string[] = []

export function cssLengthPixels(value: string, referenceSize: number, rootFontSize: number) {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return 0
  if (value.trim().endsWith('rem') || value.trim().endsWith('em')) return parsed * rootFontSize
  if (value.trim().endsWith('%')) return (parsed / 100) * referenceSize
  return parsed
}

type InteractiveSpringValueOptions<T extends HTMLElement> = {
  elementRef: RefObject<T | null>
  variable: `--${string}`
  unit?: 'px' | 'deg'
  initialValue: (element: T) => number
  targetValue: (element: T) => number
  observeAttributes?: readonly string[]
}

/** Drives an interactive CSS value with a retargetable M3 spring. */
export function useInteractiveSpringValue<T extends HTMLElement>({
  elementRef,
  variable,
  unit = 'px',
  initialValue,
  targetValue,
  observeAttributes = NO_OBSERVED_ATTRIBUTES,
}: InteractiveSpringValueOptions<T>) {
  const { reduced, scheme } = useMotionPreference()
  const springRef = useRef<PhysicsSpring | null>(null)
  const preferencesRef = useRef({ reduced, scheme })
  const targetValueRef = useRef(targetValue)
  const retargetRef = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    preferencesRef.current = { reduced, scheme }
    targetValueRef.current = targetValue
    retargetRef.current?.()
  }, [reduced, scheme, targetValue])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const spring = new PhysicsSpring(
      [initialValue(element)],
      MOTION_SPRINGS[preferencesRef.current.scheme].fast.spatial,
    )
    springRef.current = spring
    element.style.setProperty(variable, `${spring.state.position[0]}${unit}`)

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
      element.style.setProperty(variable, `${spring.advance(deltaSeconds).position[0]}${unit}`)
      if (spring.isSettled()) {
        element.style.setProperty(variable, `${spring.finish().position[0]}${unit}`)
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
      const preferences = preferencesRef.current
      spring.setSpec(MOTION_SPRINGS[preferences.scheme].fast.spatial)
      spring.retarget([targetValueRef.current(element)])
      if (preferences.reduced) {
        stopAnimation()
        element.style.setProperty(variable, `${spring.finish().position[0]}${unit}`)
      } else if (!running) {
        running = true
        animationFrame = window.requestAnimationFrame(animate)
      }
    }
    retargetRef.current = retarget

    const scheduleRetarget = () => {
      if (targetFrame) window.cancelAnimationFrame(targetFrame)
      targetFrame = window.requestAnimationFrame(retarget)
    }

    const onPointerDown = (event: PointerEvent) => {
      activePointerId = event.pointerId
      document.addEventListener('pointerup', onPointerEnd)
      document.addEventListener('pointercancel', onPointerEnd)
      scheduleRetarget()
    }
    const onPointerEnd = (event: PointerEvent) => {
      if (activePointerId !== event.pointerId) return
      activePointerId = null
      document.removeEventListener('pointerup', onPointerEnd)
      document.removeEventListener('pointercancel', onPointerEnd)
      scheduleRetarget()
    }

    const events = ['pointerenter', 'pointerleave', 'focusin', 'focusout', 'keydown', 'keyup', 'blur'] as const
    events.forEach((event) => element.addEventListener(event, scheduleRetarget))
    element.addEventListener('pointerdown', onPointerDown)
    const observer = new MutationObserver(scheduleRetarget)
    if (observeAttributes.length > 0) observer.observe(element, { attributes: true, attributeFilter: [...observeAttributes] })
    const resizeObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(scheduleRetarget)
    resizeObserver?.observe(element)
    scheduleRetarget()

    return () => {
      stopAnimation()
      if (targetFrame) window.cancelAnimationFrame(targetFrame)
      observer.disconnect()
      resizeObserver?.disconnect()
      events.forEach((event) => element.removeEventListener(event, scheduleRetarget))
      element.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerup', onPointerEnd)
      document.removeEventListener('pointercancel', onPointerEnd)
      springRef.current = null
      retargetRef.current = null
      element.style.removeProperty(variable)
    }
  }, [elementRef, initialValue, observeAttributes, unit, variable])
}

/** Keeps an exiting menu present until its retargetable spatial spring settles. */
export function useSpringPresence<T extends HTMLElement>(
  open: boolean,
  elementRef: RefObject<T | null>,
  variable: `--${string}`,
  offsetDirection: 1 | -1 = 1,
) {
  const [present, setPresent] = useState(open)
  const [previousOpen, setPreviousOpen] = useState(open)
  const { reduced, scheme } = useMotionPreference()
  const preferencesRef = useRef({ reduced, scheme })
  const openRef = useRef(open)
  const retargetRef = useRef<((nextOpen: boolean) => void) | null>(null)

  if (previousOpen !== open) {
    setPreviousOpen(open)
    if (open) setPresent(true)
  }

  useLayoutEffect(() => {
    preferencesRef.current = { reduced, scheme }
    retargetRef.current?.(openRef.current)
  }, [reduced, scheme])

  useLayoutEffect(() => {
    openRef.current = open
    retargetRef.current?.(open)
  }, [open])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const spring = new PhysicsSpring([0], MOTION_SPRINGS[preferencesRef.current.scheme].default.spatial)
    const setProgress = (progress: number) => {
      element.style.setProperty(variable, String(progress))
      element.style.setProperty('--m3-menu-presence-offset', `${(1 - progress) * 0.5 * offsetDirection}rem`)
      element.style.setProperty('--m3-menu-presence-scale', String(0.96 + progress * 0.04))
    }
    setProgress(0)

    let animationFrame = 0
    let lastTime: number | undefined
    let running = false

    const stopAnimation = () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame)
      animationFrame = 0
      running = false
      lastTime = undefined
    }

    const animate = (time: number) => {
      const deltaSeconds = lastTime === undefined ? 0 : (time - lastTime) / 1000
      lastTime = time
      setProgress(spring.advance(deltaSeconds).position[0])
      if (spring.isSettled()) {
        setProgress(spring.finish().position[0])
        animationFrame = 0
        running = false
        lastTime = undefined
        if (!openRef.current) setPresent(false)
        return
      }
      animationFrame = window.requestAnimationFrame(animate)
    }

    const retarget = (nextOpen: boolean) => {
      const preferences = preferencesRef.current
      spring.setSpec(MOTION_SPRINGS[preferences.scheme].default.spatial)
      spring.retarget([nextOpen ? 1 : 0])
      if (preferences.reduced) {
        stopAnimation()
        setProgress(spring.finish().position[0])
        setPresent(nextOpen)
      } else if (!running) {
        running = true
        animationFrame = window.requestAnimationFrame(animate)
      }
    }

    retargetRef.current = retarget
    retarget(openRef.current)

    return () => {
      stopAnimation()
      retargetRef.current = null
      element.style.removeProperty(variable)
      element.style.removeProperty('--m3-menu-presence-offset')
      element.style.removeProperty('--m3-menu-presence-scale')
    }
  }, [elementRef, offsetDirection, variable])

  return present
}
