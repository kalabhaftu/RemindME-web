'use client'

import { Card, List, ListItem, TextField } from 'material/react'
import { useMemo, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import type { ReminderItemWithDetails } from '@/app/actions/reminders'
import { MaterialSymbol } from './MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'
import Link from 'next/link'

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
  const router = useRouter()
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
      <Card variant="filled" fullWidth className="m3-master-detail-list !p-0">
        <aside className="grid max-h-[calc(100dvh_-_var(--m3-space-8)_-_var(--m3-space-8))] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-3" aria-label={`${label} list`}>
          <header className="m3-master-detail-header">
            <h2 className="m3-type-title-large-emphasized">{label}</h2>
            <p className="m3-type-body-small text-on-surface-variant">{items.length} {items.length === 1 ? 'item' : 'items'}</p>
          </header>
          <TextField
            className="m3-master-detail-search w-full"
            variant="outlined"
            id={`master-detail-search-${category}`}
            label={`Search ${label.toLocaleLowerCase()}`}
            type="search"
            value={query}
            onInput={(event) => setQuery(event.detail.value)}
            leadingIcon={symbolMarkup('search', 20)}
          />
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{resultAnnouncement}</p>
          {filteredItems.length ? (
            <List className="m3-master-detail-items" aria-label={`${label} results`}>
              {filteredItems.map((item) => (
                <ListItem
                  key={item.id}
                  kind="button"
                  selected={item.id === selectedId}
                  aria-label={item.name}
                  headline={item.name}
                  leadingIcon={symbolMarkup(CATEGORY_ICONS[category], 20)}
                  onClick={() => router.push(`/${category === 'person' ? 'people' : category === 'subscription' ? 'subscriptions' : 'tasks'}/${item.id}`)}
                />
              ))}
            </List>
          ) : (
            <p className="m3-type-body-medium text-on-surface-variant">No matching {label.toLocaleLowerCase()}.</p>
          )}
          <Link className="m3-master-detail-add underline" href={`/${category === 'person' ? 'people' : category === 'subscription' ? 'subscriptions' : 'tasks'}/new`}>
            <MaterialSymbol name="add" size={20} ariaHidden="true" />
            Add {category === 'person' ? 'person' : category}
          </Link>
        </aside>
      </Card>
      <section className="m3-master-detail-content" aria-label={`${label} details`}>
        {children}
      </section>
    </div>
  )
}
