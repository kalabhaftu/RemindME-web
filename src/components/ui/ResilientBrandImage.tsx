'use client'

import { useState } from 'react'
import { CreditCard } from '@/components/ui/MaterialIcons'
import { ExpressiveShape } from '@/components/ui/ExpressiveShape'
import { getBrandfetchLogoUrl } from '@/lib/brandfetch'
import { getNameInitials } from '@/lib/name-initials'

export function ResilientBrandImage({ name, src, brandDomain, size = 'md', fallback = 'icon' }: { name: string; src?: string | null; brandDomain?: string | null; size?: 'sm' | 'md'; fallback?: 'icon' | 'initials' }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const brandfetchSrc = getBrandfetchLogoUrl(brandDomain)
  const imageSrc = brandfetchSrc ?? src
  const imageFailed = imageSrc != null && failedSrc === imageSrc
  const dimensions = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  const initials = getNameInitials(name)
  const imageContent = imageSrc && !imageFailed
    ? <>
        {/* eslint-disable-next-line @next/next/no-img-element -- Brandfetch logos must be directly hotlinked; the optimizer would proxy them. */}
        <img src={imageSrc} alt="" className={`h-full w-full ${fallback === 'initials' ? 'object-cover' : 'object-contain'}`} onError={() => setFailedSrc(imageSrc)} />
      </>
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
