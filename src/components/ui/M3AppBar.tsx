'use client'

import { useEffect, useState, type ReactNode } from 'react'

/** Custom app-owned bar, because Material 3 Expressive app bars are unavailable for Web. */
type M3AppBarVariant = 'small' | 'medium-flexible' | 'large-flexible'
type M3AppBarAlignment = 'start' | 'center'

interface M3AppBarProps {
  title: string
  leading: ReactNode
  actions: ReactNode
  subtitle?: string
  variant?: M3AppBarVariant
  alignment?: M3AppBarAlignment
}

export function M3AppBar({
  title,
  leading,
  actions,
  subtitle,
  variant = 'small',
  alignment = 'start',
}: M3AppBarProps) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const syncScrollState = () => setScrolled(window.scrollY > 0)
    syncScrollState()
    window.addEventListener('scroll', syncScrollState, { passive: true })
    return () => window.removeEventListener('scroll', syncScrollState)
  }, [])

  return (
    <header
      className="m3-app-bar"
      data-variant={variant}
      data-alignment={alignment}
      data-scrolled={scrolled}
    >
      <div className="m3-app-bar-leading">{leading}</div>
      <div className="m3-app-bar-heading">
        <span className="m3-app-bar-title" aria-current="page">{title}</span>
        {subtitle && <span className="m3-app-bar-subtitle">{subtitle}</span>}
      </div>
      <div className="m3-app-bar-actions">{actions}</div>
    </header>
  )
}
