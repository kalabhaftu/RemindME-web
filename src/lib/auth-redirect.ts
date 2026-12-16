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

export function getLoginRedirectUrl(requestUrl: URL): URL {
  const loginUrl = new URL('/login', requestUrl.origin)
  const nextPath = getSafeInternalRedirectPath(`${requestUrl.pathname}${requestUrl.search}`)
  loginUrl.searchParams.set('next', nextPath)
  return loginUrl
}

export function getAuthenticatedLoginRedirectUrl(requestUrl: URL): URL {
  const nextPath = getSafeInternalRedirectPath(requestUrl.searchParams.get('next'))
  return new URL(nextPath, requestUrl.origin)
}
