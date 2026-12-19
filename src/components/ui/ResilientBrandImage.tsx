'use client'

import { useState } from 'react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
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
      ? <span className="text-xs font-medium">{initials}</span>
      : <MaterialSymbol name="credit_card" size={size === 'sm' ? 14 : 17} ariaHidden />

  if (fallback === 'initials') {
    return (
      <span className={`${dimensions} inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-container text-on-primary-container`} aria-hidden="true">
        {imageContent}
      </span>
    )
  }

  return (
    <span className={`${dimensions} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--m3-shape-corner-small)] bg-surface-container-high text-on-surface-variant`} aria-hidden="true">
      {imageContent}
    </span>
  )
}
