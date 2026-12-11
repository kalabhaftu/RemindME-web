import Link from 'next/link'
import { ArrowLeft, Home, SearchX } from '@/components/ui/MaterialIcons'

export default function NotFound() {
  return (
    <main className="m3-system-state">
      <section className="m3-card m3-system-state-card" aria-labelledby="not-found-heading">
        <div className="m3-system-state-icon" aria-hidden="true"><SearchX size={30} strokeWidth={1.8} /></div>
        <h1 className="m3-section-heading" id="not-found-heading">Page not found</h1>
        <p className="m3-system-state-description">
          The page or reminder you&apos;re looking for doesn&apos;t exist, may have been removed, or you don&apos;t have access.
        </p>
        <div className="m3-system-state-actions">
          <Link
            href="/"
            className="m3-button"
          >
            <Home size={18} aria-hidden="true" /> Home
          </Link>
          <Link
            href="/people"
            className="m3-button m3-button-outlined"
          >
            <ArrowLeft size={18} aria-hidden="true" /> View people
          </Link>
        </div>
      </section>
    </main>
  )
}
