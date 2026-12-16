'use client'

import { useMemo, useState, type ReactNode } from 'react'
import type { ReminderItemWithDetails } from '@/app/actions/reminders'
import { MaterialSymbol } from './MaterialSymbol'
import { M3List, M3ListItemLink } from './List'
import { M3ButtonLink } from './M3ButtonLink'
import { M3TextField } from './M3TextField'

type M3MasterDetailProps = {
  category: 'person' | 'subscription' | 'task'
  items: ReminderItemWithDetails[]
  selectedId: string
  children: ReactNode
}

const CATEGORY_LABELS = {
  person: 'People',
  subscription: 'Subscriptions',
  task: 'Tasks',
} as const

const CATEGORY_ICONS = {
  person: 'person',
  subscription: 'credit_card',
  task: 'task_alt',
} as const

export function M3MasterDetail({ category, items, selectedId, children }: M3MasterDetailProps) {
  const label = CATEGORY_LABELS[category]
  const [query, setQuery] = useState('')
  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return items.filter((item) => item.category === category && item.name.toLocaleLowerCase().includes(normalizedQuery))
  }, [category, items, query])
  const resultNoun = category === 'person' ? 'person' : category
  const resultPlural = category === 'person' ? 'people' : `${resultNoun}s`
  const resultCountLabel = `${filteredItems.length} ${filteredItems.length === 1 ? resultNoun : resultPlural}`
  const resultAnnouncement = query.trim()
    ? `${resultCountLabel} found`
    : `${resultCountLabel} available`

  return (
    <div className="m3-master-detail">
      <aside className="m3-card m3-master-detail-list" aria-label={`${label} list`}>
        <header className="m3-master-detail-header">
          <h2 className="m3-type-title-large-emphasized">{label}</h2>
          <p className="m3-type-body-small text-on-surface-variant">{items.length} {items.length === 1 ? 'item' : 'items'}</p>
        </header>
        <M3TextField
          id={`master-detail-search-${category}`}
          label={`Search ${label.toLocaleLowerCase()}`}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          leadingIcon={<MaterialSymbol name="search" size={20} />}
          wrapperClassName="m3-master-detail-search"
        />
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{resultAnnouncement}</p>
        {filteredItems.length ? (
          <M3List className="m3-master-detail-items" aria-label={`${label} results`}>
            {filteredItems.map((item) => (
              <M3ListItemLink
                key={item.id}
                href={`/${category === 'person' ? 'people' : category === 'subscription' ? 'subscriptions' : 'tasks'}/${item.id}`}
                selected={item.id === selectedId}
                aria-label={item.name}
                headline={item.name}
                lines={1}
              >
                <span className="m3-master-detail-icon" aria-hidden="true"><MaterialSymbol name={CATEGORY_ICONS[category]} size={20} /></span>
              </M3ListItemLink>
            ))}
          </M3List>
        ) : (
          <p className="m3-type-body-medium text-on-surface-variant">No matching {label.toLocaleLowerCase()}.</p>
        )}
        <M3ButtonLink className="m3-master-detail-add" variant="tonal" href={`/${category === 'person' ? 'people' : category === 'subscription' ? 'subscriptions' : 'tasks'}/new`}>
          <MaterialSymbol name="add" size={20} ariaHidden="true" />
          Add {category === 'person' ? 'person' : category}
        </M3ButtonLink>
      </aside>
      <section className="m3-master-detail-content" aria-label={`${label} details`}>
        {children}
      </section>
    </div>
  )
}
