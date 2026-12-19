import type { AriaAttributes, CSSProperties } from 'react'

type MaterialSymbolProps = {
  name: string
  size?: number
  weight?: number
  filled?: boolean
  className?: string
  style?: CSSProperties
  ariaHidden?: AriaAttributes['aria-hidden']
  ariaLabel?: string
}

/** Google Material Symbols, supplied from the self-hosted Google Fonts build. */
export function MaterialSymbol({
  name,
  size = 24,
  weight = 400,
  filled = false,
  className = '',
  style: customStyle,
  ariaHidden,
  ariaLabel,
}: MaterialSymbolProps) {
  const style = {
    ...customStyle,
    '--m3-symbol-size': size,
    '--m3-symbol-weight': weight,
    '--m3-symbol-fill': filled ? 1 : 0,
  } as CSSProperties

  return (
    <span
      className={`m3-symbol ${className}`.trim()}
      style={style}
      aria-hidden={ariaHidden ?? (ariaLabel ? undefined : true)}
      aria-label={ariaLabel}
      role={ariaLabel ? 'img' : undefined}
    >
      {name}
    </span>
  )
}
