import Link from 'next/link'
import { Card } from 'material/react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

type Section = { title: string; body: string[] }

export function LegalDocument({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <main className="m3-legal-page">
      <div className="m3-legal-content">
        <Link href="/login" className="inline-flex items-center gap-2 text-primary hover:underline"><MaterialSymbol name="arrow_back" size={18} ariaHidden />RemindME</Link>
        <Card variant="elevated" fullWidth className="m3-legal-document">
          <article className="m3-legal-document-content -m-4 p-[clamp(1.25rem,5vw,2.5rem)]">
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
        </Card>
      </div>
    </main>
  )
}
