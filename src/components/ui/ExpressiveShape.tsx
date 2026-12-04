import type { CSSProperties, ReactNode } from 'react'
import { materialShape, radialProfile, type MaterialShapeName } from 'material/core/shapes'
export { M3_EXPRESSIVE_SHAPE_NAMES } from './shape-catalog'

const SHAPE_SAMPLE_COUNT = 96
const clipPaths = new Map<MaterialShapeName, string>()

function toClipPath(name: MaterialShapeName) {
  const cached = clipPaths.get(name)
  if (cached) return cached

  const profile = radialProfile(materialShape(name), SHAPE_SAMPLE_COUNT)
  const points = Array.from(profile.radii, (radius, index) => {
    const angle = (index / SHAPE_SAMPLE_COUNT) * Math.PI * 2
    const normalizedRadius = radius / profile.maxRadius
    const x = 50 + Math.cos(angle) * normalizedRadius * 50
    const y = 50 + Math.sin(angle) * normalizedRadius * 50
    return `${x.toFixed(2)}% ${y.toFixed(2)}%`
  })
  const path = `polygon(${points.join(',')})`
  clipPaths.set(name, path)
  return path
}

type ExpressiveShapeProps = {
  name: MaterialShapeName
  morphTo?: MaterialShapeName
  className?: string
  children?: ReactNode
  title?: string
}

/** Shape mask and morph target for the M3 Expressive 35-shape library. */
export function ExpressiveShape({ name, morphTo, className = '', children, title }: ExpressiveShapeProps) {
  const style = {
    '--m3-expressive-shape': toClipPath(name),
    '--m3-expressive-shape-target': toClipPath(morphTo ?? name),
  } as CSSProperties

  return (
    <span className={`m3-expressive-shape ${className}`.trim()} style={style} aria-hidden="true" title={title}>
      {children}
    </span>
  )
}
