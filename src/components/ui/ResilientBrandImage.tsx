'use client'

import { useState } from 'react'
import { CreditCard } from 'lucide-react'
import { ExpressiveShape } from '@/components/ui/ExpressiveShape'

export function ResilientBrandImage({ name, src, size = 'md', fallback = 'icon' }: { name: string; src?: string | null; size?: 'sm' | 'md'; fallback?: 'icon' | 'initials' }) {
  const [failed, setFailed] = useState(false)
  const dimensions = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'R'
  const imageContent = src && !failed
    ? <img src={src} alt="" className={`h-full w-full ${fallback === 'initials' ? 'object-cover' : 'object-contain'}`} onError={() => setFailed(true)} />
    : fallback === 'initials'
      ? <span className="text-xs font-semibold">{initials}</span>
      : <CreditCard size={size === 'sm' ? 14 : 17} aria-hidden="true" />

  if (fallback === 'initials') {
    return (
      <ExpressiveShape name="circle" morphTo="softBurst" className={`m3-avatar-mark ${dimensions}`} title={name}>
        {imageContent}
      </ExpressiveShape>
    )
  }

  return (
    <span className={`${dimensions} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--m3-shape-corner-small)] bg-surface-container-high text-on-surface-variant`} aria-hidden="true" title={name}>
      {imageContent}
    </span>
  )
}
