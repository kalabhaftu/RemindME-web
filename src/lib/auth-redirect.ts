/** Accept only same-origin app paths for post-auth navigation. */
export function getSafeInternalRedirectPath(candidate: string | null | undefined): string {
  if (!candidate || !candidate.startsWith('/')) return '/'
  try {
    const destination = new URL(candidate, 'https://remindme.invalid')
    if (destination.origin !== 'https://remindme.invalid') return '/'
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return '/'
  }
}
