import Link from 'next/link'
import { Card } from 'material/react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

export default function NotFound() {
  return (
    <main className="m3-system-state">
      <Card variant="outlined" fullWidth className="mx-auto max-w-[31rem]">
        <section className="m3-system-state-card -m-4" aria-labelledby="not-found-heading">
          <div className="m3-system-state-icon" aria-hidden="true"><MaterialSymbol name="search_off" size={30} ariaHidden /></div>
          <h1 className="m3-section-heading" id="not-found-heading">Page not found</h1>
          <p className="m3-system-state-description">
            The page or reminder you&apos;re looking for doesn&apos;t exist, may have been removed, or you don&apos;t have access.
          </p>
          <div className="m3-system-state-actions">
            <Link href="/" className="inline-flex items-center gap-2 text-primary hover:underline"><MaterialSymbol name="home" size={18} ariaHidden /> Home</Link>
            <Link href="/people" className="inline-flex items-center gap-2 text-primary hover:underline"><MaterialSymbol name="arrow_back" size={18} ariaHidden /> View people</Link>
          </div>
        </section>
      </Card>
    </main>
  )
}
