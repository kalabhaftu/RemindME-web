import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { M3ButtonLink } from '@/components/ui/M3ButtonLink'

type Section = { title: string; body: string[] }

export function LegalDocument({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <main className="m3-legal-page">
      <div className="m3-legal-content">
        <M3ButtonLink href="/login" variant="text" leadingIcon={<ArrowLeft size={18} />}>RemindME</M3ButtonLink>
        <article className="rm-surface-elevated m3-legal-document">
          <p className="m3-eyebrow m3-type-label-large-emphasized">RemindME · draft for review</p>
          <h1 className="m3-page-title">{title}</h1>
          <p className="m3-legal-updated">Last updated {updated}</p>
          <div className="m3-legal-sections">
            {sections.map(section => (
              <section className="m3-legal-section" key={section.title}>
                <h2 className="m3-type-title-large-emphasized">{section.title}</h2>
                <div>
                  {section.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  )
}
