/** Stable Brandfetch Logo API URL for a domain selected from live search results. */
export function getBrandfetchLogoUrl(domain: string | null | undefined): string | undefined {
  const clientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID
  const normalizedDomain = domain?.trim()

  if (!clientId || !normalizedDomain) return undefined

  return `https://cdn.brandfetch.io/domain/${encodeURIComponent(normalizedDomain)}/w/128/h/128/icon.webp?c=${encodeURIComponent(clientId)}`
}

/** Search result image URLs are time-limited; only accept Brandfetch's HTTPS CDN URLs. */
export function isBrandfetchIconUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false

  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'cdn.brandfetch.io'
  } catch {
    return false
  }
}
