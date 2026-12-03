'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { RefreshCw, Home, AlertCircle } from 'lucide-react'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('App runtime error caught by boundary:', error)
  }, [error])

  return (
    <main className="m3-system-state">
      <section className="m3-card m3-system-state-card" aria-labelledby="error-heading">
        <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true">
          <AlertCircle size={30} strokeWidth={1.8} />
        </div>
        <h1 className="m3-section-heading" id="error-heading">Something went wrong</h1>
        <p className="m3-system-state-description">
          An unexpected error occurred while loading this view. You can reload or return to the dashboard.
        </p>
        <div className="m3-system-state-actions">
          <button
            type="button"
            onClick={() => reset()}
            className="m3-button"
          >
            <RefreshCw size={18} aria-hidden="true" /> Try again
          </button>
          <Link
            href="/"
            className="m3-button m3-button-outlined"
          >
            <Home size={18} aria-hidden="true" /> Home
          </Link>
        </div>
      </section>
    </main>
  )
}
