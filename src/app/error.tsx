'use client'

import { useEffect, useRef } from 'react'
import { RefreshCw, Home, AlertCircle } from '@/components/ui/MaterialIcons'
import { M3Button } from '@/components/ui/Button'
import { M3ButtonLink } from '@/components/ui/M3ButtonLink'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    console.error('App runtime error caught by boundary:', error)
    headingRef.current?.focus()
  }, [error])

  function handleRetry() {
    const observer = new MutationObserver(() => {
      if (document.getElementById('error-heading')) return
      const mainContent = document.getElementById('main-content')
      if (!mainContent) return

      observer.disconnect()
      window.clearTimeout(expiration)
      mainContent.focus()
    })
    const expiration = window.setTimeout(() => observer.disconnect(), 30_000)
    observer.observe(document.body, { childList: true, subtree: true })
    reset()
    window.setTimeout(() => {
      if (document.getElementById('error-heading')) headingRef.current?.focus()
    }, 0)
  }

  return (
    <main className="m3-system-state">
      <section className="m3-card m3-system-state-card" aria-labelledby="error-heading">
        <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true">
          <AlertCircle size={30} strokeWidth={1.8} />
        </div>
        <h1 ref={headingRef} className="m3-section-heading" id="error-heading" tabIndex={-1}>Something went wrong</h1>
        <p className="m3-system-state-description">
          An unexpected error occurred while loading this view. You can reload or return to the dashboard.
        </p>
        <div className="m3-system-state-actions">
          <M3Button
            type="button"
            onClick={handleRetry}
          >
            <RefreshCw size={18} aria-hidden="true" /> Try again
          </M3Button>
          <M3ButtonLink
            href="/"
            variant="outlined"
            leadingIcon={<Home size={18} />}
          >
            Home
          </M3ButtonLink>
        </div>
      </section>
    </main>
  )
}
