'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { MaterialShapeName } from 'material/core/shapes'
import { materialShapeClipPath } from '@/lib/design/expressive-shapes.mjs'
import { PhysicsSpring } from '@/lib/design/motion'
import { getDefaultSpatialSpring, useMotionPreference } from '@/lib/design/use-motion-preference'
export { M3_EXPRESSIVE_SHAPE_NAMES } from './shape-catalog'

type ExpressiveShapeProps = {
  name: MaterialShapeName
  morphTo?: MaterialShapeName
  className?: string
  children?: ReactNode
  title?: string
}

function getCoordinates(clipPath: string) {
  return Array.from(
    clipPath.matchAll(/(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%/g),
    (match) => [Number(match[1]), Number(match[2])],
  ).flat()
}

function toClipPath(values: Float64Array) {
  const points = Array.from({ length: values.length / 2 }, (_, index) =>
    `${values[index * 2].toFixed(3)}% ${values[index * 2 + 1].toFixed(3)}%`,
  )
  return `polygon(${points.join(',')})`
}

/** Shape mask and spring-morphed target for the M3 Expressive 35-shape library. */
export function ExpressiveShape({ name, morphTo, className = '', children, title }: ExpressiveShapeProps) {
  const elementRef = useRef<HTMLSpanElement>(null)
  const springRef = useRef<PhysicsSpring | null>(null)
  const [isActive, setIsActive] = useState(false)
  const { reduced, scheme } = useMotionPreference()
  const baseShape = materialShapeClipPath(name)
  const targetShape = materialShapeClipPath(morphTo ?? name)
  const style: CSSProperties = {
    '--m3-expressive-shape': baseShape,
    '--m3-expressive-shape-target': targetShape,
    clipPath: baseShape,
    transition: 'none',
  } as CSSProperties

  useEffect(() => {
    const shape = elementRef.current
    const interactionRoot = shape?.closest<HTMLElement>('.m3-brand, .m3-person-link')
    if (!shape || !interactionRoot || !morphTo) return

    const hoverAvailable = window.matchMedia('(hover: hover)')
    const updateActive = () => {
      setIsActive(
        (hoverAvailable.matches && interactionRoot.matches(':hover'))
        || interactionRoot.matches(':focus-visible'),
      )
    }
    const events = ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'pointercancel', 'focusin', 'focusout', 'keydown', 'keyup'] as const
    events.forEach((event) => interactionRoot.addEventListener(event, updateActive))
    hoverAvailable.addEventListener('change', updateActive)
    updateActive()

    return () => {
      events.forEach((event) => interactionRoot.removeEventListener(event, updateActive))
      hoverAvailable.removeEventListener('change', updateActive)
    }
  }, [morphTo])

  useEffect(() => {
    const shape = elementRef.current
    if (!shape) return

    const initial = getCoordinates(baseShape)
    const target = getCoordinates(isActive ? targetShape : baseShape)
    if (initial.length === 0 || initial.length !== target.length) return

    let spring = springRef.current
    if (!spring || spring.state.position.length !== initial.length) {
      spring = new PhysicsSpring(initial, getDefaultSpatialSpring(scheme))
      springRef.current = spring
      shape.style.clipPath = toClipPath(spring.state.position)
    }
    spring.setSpec(getDefaultSpatialSpring(scheme))
    spring.retarget(target)

    if (reduced) {
      shape.style.clipPath = toClipPath(spring.finish().position)
      return
    }

    let frame = 0
    let lastTime: number | undefined
    const animate = (time: number) => {
      const deltaSeconds = lastTime === undefined ? 0 : (time - lastTime) / 1000
      lastTime = time
      shape.style.clipPath = toClipPath(spring!.advance(deltaSeconds).position)

      if (spring!.isSettled()) {
        shape.style.clipPath = toClipPath(spring!.finish().position)
        return
      }
      frame = window.requestAnimationFrame(animate)
    }

    if (spring.isSettled()) {
      shape.style.clipPath = toClipPath(spring.finish().position)
    } else {
      frame = window.requestAnimationFrame(animate)
    }

    return () => window.cancelAnimationFrame(frame)
  }, [baseShape, targetShape, isActive, reduced, scheme])

  return (
    <span ref={elementRef} className={`m3-expressive-shape ${className}`.trim()} style={style} aria-hidden="true" title={title}>
      {children}
    </span>
  )
}
