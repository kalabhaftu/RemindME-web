'use client'

import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { M3Button } from '@/components/ui/Button'
import { M3BackLink } from '@/components/ui/M3BackLink'

interface RouteLoadErrorProps {
  title: string
  message?: string
  backHref?: string
}

export function RouteLoadError({ title, message = 'Check your connection and try loading this page again.', backHref = '/' }: RouteLoadErrorProps) {
  return (
    <main className="m3-system-state">
      <section className="m3-card m3-system-state-card" role="alert" aria-labelledby="route-load-error-heading">
        <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true">
          <MaterialSymbol name="error" size={28} />
        </div>
        <h1 id="route-load-error-heading" className="m3-section-heading">{title}</h1>
        <p className="m3-system-state-description">{message}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <M3Button variant="tonal" onClick={() => window.location.reload()}>
            Try again
          </M3Button>
          <M3BackLink href={backHref}>Back</M3BackLink>
        </div>
      </section>
    </main>
  )
}
