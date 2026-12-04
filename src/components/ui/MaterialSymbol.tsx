import type { CSSProperties } from 'react'

type MaterialSymbolProps = {
  name: string
  size?: number
  weight?: number
  filled?: boolean
  className?: string
  style?: CSSProperties
}

/** Google Material Symbols, supplied from the self-hosted Google Fonts build. */
export function MaterialSymbol({
  name,
  size = 24,
  weight = 400,
  filled = false,
  className = '',
  style: customStyle,
}: MaterialSymbolProps) {
  const style = {
    ...customStyle,
    '--m3-symbol-size': size,
    '--m3-symbol-weight': weight,
    '--m3-symbol-fill': filled ? 1 : 0,
  } as CSSProperties

  return (
    <span className={`m3-symbol ${className}`.trim()} style={style} aria-hidden="true">
      {name}
    </span>
  )
}
