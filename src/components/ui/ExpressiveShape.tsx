import type { CSSProperties, ReactNode } from 'react'
import type { MaterialShapeName } from 'material/core/shapes'
import { materialShapeClipPath } from '@/lib/design/expressive-shapes.mjs'
export { M3_EXPRESSIVE_SHAPE_NAMES } from './shape-catalog'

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
    '--m3-expressive-shape': materialShapeClipPath(name),
    '--m3-expressive-shape-target': materialShapeClipPath(morphTo ?? name),
  } as CSSProperties

  return (
    <span className={`m3-expressive-shape ${className}`.trim()} style={style} aria-hidden="true" title={title}>
      {children}
    </span>
  )
}
