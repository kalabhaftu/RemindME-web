'use client'

import { useRouter } from 'next/navigation'
import { Card, IconButton } from 'material/react'
import { symbolMarkup } from './dashboard-icons'
import { ReminderOccurrence } from '@/utils/computed-fields'
import { getZodiacSign } from '@/utils/computed'
import { getEditHref } from '@/lib/edit-links'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { format, isToday, isTomorrow } from 'date-fns'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

interface SelectedDayPanelProps {
  date: Date
  occurrences: ReminderOccurrence[]
  onClose: () => void
  onMarkDone: (id: string, date: string) => void
}

function ItemDetails({ occurrence }: { occurrence: ReminderOccurrence }) {
  const item = occurrence.item
  if (item.category === 'person' && item.person_details?.birthdate) {
    const age = new Date(occurrence.date).getFullYear() - new Date(item.person_details.birthdate).getFullYear()
    const zodiac = getZodiacSign(item.person_details.birthdate)
    return <p className="m3-type-body-medium mt-1 text-on-surface-variant">Turns {age} · {zodiac}</p>
  }

  if (item.category === 'subscription' && item.subscription_details) {
    const subscription = item.subscription_details
    return (
      <div className="m3-type-body-medium mt-2 flex items-center gap-2 text-on-surface-variant">
        {(subscription.logo_url || subscription.logo_domain) && <ResilientBrandImage name={item.name} src={subscription.logo_url} brandDomain={subscription.logo_domain} size="sm" />}
        <span>{subscription.billing_currency} {subscription.billing_amount} / {subscription.cycle}</span>
      </div>
    )
  }

  if (item.category === 'task') return <p className="m3-type-body-medium mt-1 text-on-surface-variant">Due {format(occurrence.date, 'MMM d, yyyy')}</p>
  return null
}

export function SelectedDayPanel({ date, occurrences, onClose, onMarkDone }: SelectedDayPanelProps) {
  const router = useRouter()
  const title = isToday(date) ? 'Today' : isTomorrow(date) ? 'Tomorrow' : format(date, 'EEEE, MMM d, yyyy')

  return (
    <Card variant="filled"><aside className="grid gap-3" aria-label={`Reminders for ${title}`}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="m3-section-title">{title}</h2>
        <IconButton onClick={onClose} aria-label="Close selected day" icon={symbolMarkup("close")} />
      </header>

      {occurrences.length === 0 ? (
        <div className="m3-empty-state rounded-2xl bg-surface-container-low p-6">
          <MaterialSymbol name="event_upcoming" size={26} aria-hidden="true" />
          <p>No reminders on this day.</p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {occurrences.map((occurrence, index) => (
            <li key={`${occurrence.item.id}-${index}`} className="flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-surface-container-low px-4 py-3">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: occurrence.item.color_accent || 'var(--m3-primary)' }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h3 className="m3-type-title-medium-emphasized truncate text-on-surface">{occurrence.item.name}</h3>
                <ItemDetails occurrence={occurrence} />
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {occurrence.item.category === 'task' && occurrence.status !== 'completed-past' && (
                  <IconButton
                    onClick={() => onMarkDone(occurrence.item.id, format(occurrence.date, 'yyyy-MM-dd'))}
                    aria-label={`Mark ${occurrence.item.name} done`}
                  icon={symbolMarkup("check_circle")} />
                )}
                {occurrence.status === 'completed-past' && <MaterialSymbol name="check_circle" className="text-primary" size={19} aria-label="Completed" />}
                <IconButton
                    onClick={() => router.push(getEditHref(occurrence.item))} aria-label={`Edit ${occurrence.item.name}`} icon={symbolMarkup("edit")} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside></Card>
  )
}
