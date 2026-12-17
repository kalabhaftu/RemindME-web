'use client'

import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { MOTION_SPRINGS, PhysicsSpring } from '@/lib/design/motion'
import { useMotionPreference } from '@/lib/design/use-motion-preference'

export interface M3TabOption<Value extends string> {
  value: Value
  label: ReactNode
  disabled?: boolean
}

export interface M3TabsProps<Value extends string> {
  value: Value
  options: readonly M3TabOption<Value>[]
  onChange: (value: Value) => void
  /** Name announced by assistive technology for the tab list. */
  'aria-label': string
  idPrefix: string
  className?: string
}

export function M3Tabs<Value extends string>({
  value,
  options,
  onChange,
  'aria-label': ariaLabel,
  idPrefix,
  className,
}: M3TabsProps<Value>) {
  const tabRefs = useRef(new Map<Value, HTMLButtonElement>())
  const rootRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const springRef = useRef<PhysicsSpring | null>(null)
  const { reduced, scheme } = useMotionPreference()

  useLayoutEffect(() => {
    const root = rootRef.current
    const indicator = indicatorRef.current
    const selectedTab = tabRefs.current.get(value)
    if (!root || !indicator || !selectedTab) {
      indicatorRef.current?.setAttribute('data-visible', 'false')
      return
    }

    const target = [selectedTab.offsetLeft, selectedTab.offsetWidth]
    const spring = springRef.current
    if (!spring || spring.state.position.length !== target.length) {
      const initial = new PhysicsSpring(target, MOTION_SPRINGS[scheme].default.spatial)
      springRef.current = initial
      indicator.style.setProperty('--m3-tabs-indicator-x', `${target[0]}px`)
      indicator.style.setProperty('--m3-tabs-indicator-width', `${target[1]}px`)
    } else {
      spring.setSpec(MOTION_SPRINGS[scheme].default.spatial)
      spring.retarget(target)
      if (reduced) {
        const settled = spring.finish().position
        indicator.style.setProperty('--m3-tabs-indicator-x', `${settled[0]}px`)
        indicator.style.setProperty('--m3-tabs-indicator-width', `${settled[1]}px`)
      }
    }
    indicator.setAttribute('data-visible', 'true')

    let frame = 0
    let lastTime: number | undefined
    const animate = (time: number) => {
      const activeSpring = springRef.current
      if (!activeSpring) return
      const deltaSeconds = lastTime === undefined ? 0 : (time - lastTime) / 1000
      lastTime = time
      const position = activeSpring.advance(deltaSeconds).position
      indicator.style.setProperty('--m3-tabs-indicator-x', `${position[0]}px`)
      indicator.style.setProperty('--m3-tabs-indicator-width', `${position[1]}px`)
      if (activeSpring.isSettled()) {
        const settled = activeSpring.finish().position
        indicator.style.setProperty('--m3-tabs-indicator-x', `${settled[0]}px`)
        indicator.style.setProperty('--m3-tabs-indicator-width', `${settled[1]}px`)
        return
      }
      frame = window.requestAnimationFrame(animate)
    }

    if (!reduced && springRef.current && !springRef.current.isSettled()) {
      frame = window.requestAnimationFrame(animate)
    }

    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => {
      const next = [selectedTab.offsetLeft, selectedTab.offsetWidth]
      const activeSpring = springRef.current
      if (!activeSpring) return
      activeSpring.setSpec(MOTION_SPRINGS[scheme].default.spatial)
      activeSpring.retarget(next)
      if (reduced) {
        const settled = activeSpring.finish().position
        indicator.style.setProperty('--m3-tabs-indicator-x', `${settled[0]}px`)
        indicator.style.setProperty('--m3-tabs-indicator-width', `${settled[1]}px`)
      } else if (!frame) {
        lastTime = undefined
        frame = window.requestAnimationFrame(animate)
      }
    })
    observer?.observe(root)
    tabRefs.current.forEach((tab) => observer?.observe(tab))

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [options, reduced, scheme, value])

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: Value) => {
    const enabled = options.filter((option) => !option.disabled)
    const currentIndex = enabled.findIndex((option) => option.value === current)
    if (currentIndex < 0) return

    const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? enabled.length - 1
        : event.key === 'ArrowRight'
          ? (currentIndex + direction + enabled.length) % enabled.length
          : event.key === 'ArrowLeft'
            ? (currentIndex - direction + enabled.length) % enabled.length
            : -1
    const next = enabled[nextIndex]
    if (!next) return

    event.preventDefault()
    onChange(next.value)
    tabRefs.current.get(next.value)?.focus()
  }

  return (
    <div ref={rootRef} className={cn('m3-tabs', className)} role="tablist" aria-label={ariaLabel} aria-orientation="horizontal">
      {options.map((option) => {
        const selected = option.value === value
        const tabId = `${idPrefix}-tab-${option.value}`
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) tabRefs.current.set(option.value, element)
              else tabRefs.current.delete(option.value)
            }}
            id={tabId}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${option.value}`}
            tabIndex={selected ? 0 : -1}
            disabled={option.disabled}
            className="m3-tab"
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, option.value)}
          >
            {option.label}
          </button>
        )
      })}
      <span ref={indicatorRef} className="m3-tabs-indicator" aria-hidden="true" data-visible="false" />
    </div>
  )
}
