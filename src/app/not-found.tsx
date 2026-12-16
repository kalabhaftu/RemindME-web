import { ArrowLeft, Home, SearchX } from '@/components/ui/MaterialIcons'
import { M3ButtonLink } from '@/components/ui/M3ButtonLink'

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
          <M3ButtonLink
            href="/"
            leadingIcon={<Home size={18} />}
          >
            Home
          </M3ButtonLink>
          <M3ButtonLink
            href="/people"
            variant="outlined"
            leadingIcon={<ArrowLeft size={18} />}
          >
            View people
          </M3ButtonLink>
        </div>
      </section>
    </main>
  )
}
