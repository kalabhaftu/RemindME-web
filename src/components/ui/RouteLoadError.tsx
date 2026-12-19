'use client'

import Link from 'next/link'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button, Card } from 'material/react'

interface RouteLoadErrorProps {
  title: string
  message?: string
  backHref?: string
}

export function RouteLoadError({ title, message = 'Check your connection and try loading this page again.', backHref = '/' }: RouteLoadErrorProps) {
  return (
    <main className="m3-system-state">
      <Card variant="outlined" fullWidth className="mx-auto max-w-[31rem]">
        <section className="m3-system-state-card -m-4" role="alert" aria-labelledby="route-load-error-heading">
          <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true">
            <MaterialSymbol name="error" size={28} />
          </div>
          <h1 id="route-load-error-heading" className="m3-section-heading">{title}</h1>
          <p className="m3-system-state-description">{message}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="tonal" onClick={() => window.location.reload()}>Try again</Button>
            <Link href={backHref} className="inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
              <MaterialSymbol name="arrow_back" size={20} ariaHidden />
              Back
            </Link>
          </div>
        </section>
      </Card>
    </main>
  )
}
