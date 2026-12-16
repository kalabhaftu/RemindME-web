'use client'

import { useEffect, useRef, useState } from 'react'
import { getBrandfetchLogoUrl, isBrandfetchIconUrl } from '@/lib/brandfetch'
import { M3Button } from '@/components/ui/Button'
import { M3List, M3ListItemButton } from '@/components/ui/List'
import { M3TextField } from '@/components/ui/M3TextField'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'

type BrandSearchMatch = { name: string; domain: string; icon: string }

type BrandPickerProps = {
  name: string
  logoUrl: string
  logoDomain: string
  previewUrl?: string
  onSelect: (brand: { domain: string; icon: string }) => void
}

export function BrandPicker({ name, logoUrl, logoDomain, previewUrl, onSelect }: BrandPickerProps) {
  const [matches, setMatches] = useState<BrandSearchMatch[]>([])
  const [resultsFor, setResultsFor] = useState('')
  const [searchState, setSearchState] = useState<'idle' | 'loading' | 'complete' | 'failed'>('idle')
  const [searchTerm, setSearchTerm] = useState(name)
  const requestId = useRef(0)
  const previousName = useRef(name)
  const query = searchTerm.trim()
  const clientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID
  const resultsAreCurrent = resultsFor === query

  useEffect(() => {
    const previous = previousName.current
    previousName.current = name
    setSearchTerm(current => current === previous ? name : current)
  }, [name])

  const searchBrands = async () => {
    if (!query) return
    const currentRequest = ++requestId.current
    setResultsFor(query)
    setMatches([])

    if (!clientId) {
      setSearchState('failed')
      return
    }

    setSearchState('loading')
    try {
      const response = await fetch(`https://api.brandfetch.io/v2/search/${encodeURIComponent(query)}?c=${encodeURIComponent(clientId)}`)
      if (!response.ok) throw new Error(`Brand search failed (${response.status})`)
      const result = await response.json() as BrandSearchMatch[]
      if (currentRequest !== requestId.current) return
      setMatches(Array.isArray(result)
        ? result.filter(brand => brand?.name && brand?.domain && isBrandfetchIconUrl(brand.icon))
        : [])
      setSearchState('complete')
    } catch {
      if (currentRequest === requestId.current) setSearchState('failed')
    }
  }

  const selectBrand = (brand: BrandSearchMatch) => {
    requestId.current += 1
    setMatches([])
    setResultsFor('')
    setSearchState('idle')
    onSelect({ domain: brand.domain, icon: brand.icon })
  }

  const currentPreviewUrl = previewUrl || getBrandfetchLogoUrl(logoDomain) || logoUrl

  return (
    <div className="mt-3 grid gap-2">
      <M3TextField
        id="subscription-logo-search"
        label="Search logo by name or website"
        supportingText="Search with a service name or its exact domain; the service name above stays unchanged. Confirm the domain before choosing."
        value={searchTerm}
        onChange={event => setSearchTerm(event.target.value)}
        placeholder="Brand name or website domain"
      />
      <div className="flex flex-wrap items-center gap-3">
        <M3Button
          variant="tonal"
          disabled={!query || (searchState === 'loading' && resultsAreCurrent)}
          onClick={() => void searchBrands()}
        >
          {searchState === 'loading' && resultsAreCurrent ? 'Searching…' : 'Search brands'}
        </M3Button>
        <span className="text-xs text-on-surface-variant" role="status" aria-live="polite">
          {resultsAreCurrent && searchState === 'loading'
            ? 'Searching Brandfetch…'
            : resultsAreCurrent && searchState === 'failed'
              ? clientId ? 'Brand search is unavailable. Try again shortly.' : 'Brand search is not configured yet.'
              : resultsAreCurrent && searchState === 'complete' && matches.length === 0
                ? 'No matching brands found. Try the website domain.'
                : ''}
        </span>
      </div>

      {resultsAreCurrent && matches.length > 0 && (
        <M3List className="grid gap-2" aria-label="Matching brands">
          {matches.map(brand => (
            <M3ListItemButton
              key={brand.domain}
              leading={(
                // eslint-disable-next-line @next/next/no-img-element -- Brandfetch requires its returned icon URL to be embedded directly.
                <img src={brand.icon} alt="" className="h-10 w-10 rounded-lg object-contain" />
              )}
              headline={brand.name}
              supportingText={brand.domain}
              selected={logoDomain === brand.domain}
              aria-label={`Choose ${brand.name}, ${brand.domain}`}
              onClick={() => selectBrand(brand)}
            >
              {null}
            </M3ListItemButton>
          ))}
        </M3List>
      )}

      {currentPreviewUrl && (
        <div className="flex min-w-0 items-center gap-3 rounded-lg bg-surface-container-lowest p-3">
          <ResilientBrandImage name={name} src={currentPreviewUrl} />
          <span className="min-w-0 truncate text-xs text-on-surface-variant">{logoDomain || 'Logo preview'}</span>
        </div>
      )}
    </div>
  )
}
