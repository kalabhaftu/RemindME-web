'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Button, Card } from 'material/react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'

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
      <Card variant="outlined" fullWidth className="mx-auto max-w-[31rem]">
        <section className="m3-system-state-card -m-4" aria-labelledby="error-heading">
          <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true">
            <MaterialSymbol name="error" size={30} ariaHidden />
          </div>
          <h1 ref={headingRef} className="m3-section-heading" id="error-heading" tabIndex={-1}>Something went wrong</h1>
          <p className="m3-system-state-description">
            An unexpected error occurred while loading this view. You can reload or return to the dashboard.
          </p>
          <div className="m3-system-state-actions">
            <Button type="button" icon={symbolMarkup('refresh', 18)} onClick={handleRetry}>Try again</Button>
            <Link href="/" className="inline-flex items-center gap-2 text-primary hover:underline"><MaterialSymbol name="home" size={18} ariaHidden /> Home</Link>
          </div>
        </section>
      </Card>
    </main>
  )
}
