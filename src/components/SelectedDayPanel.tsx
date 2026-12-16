'use client'

import { ReminderOccurrence } from '@/utils/computed-fields'
import { getZodiacSign } from '@/utils/computed'
import { getEditHref } from '@/lib/edit-links'
import { M3List } from '@/components/ui/List'
import { M3IconButton } from '@/components/ui/Button'
import { M3IconButtonLink } from '@/components/ui/M3ButtonLink'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { format, isToday, isTomorrow } from 'date-fns'
import { CalendarClock, CheckCircle2, Edit2, X } from '@/components/ui/MaterialIcons'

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
  const title = isToday(date) ? 'Today' : isTomorrow(date) ? 'Tomorrow' : format(date, 'EEEE, MMM d, yyyy')

  return (
    <aside className="m3-card grid gap-4 p-4 sm:sticky sm:top-5 sm:p-5" aria-label={`Reminders for ${title}`}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="m3-section-title">{title}</h2>
        <M3IconButton onClick={onClose} aria-label="Close selected day">
          <X size={19} aria-hidden="true" />
        </M3IconButton>
      </header>

      {occurrences.length === 0 ? (
        <div className="m3-empty-state rounded-2xl bg-surface-container-low p-6">
          <CalendarClock size={26} strokeWidth={1.7} aria-hidden="true" />
          <p>No reminders on this day.</p>
        </div>
      ) : (
        <M3List className="grid gap-2">
          {occurrences.map((occurrence, index) => (
            <li key={`${occurrence.item.id}-${index}`} className="flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-surface-container-low p-3">
              <div className="min-w-0 flex-1">
                <span className="mb-1 block h-2 w-2 rounded-full" style={{ backgroundColor: occurrence.item.color_accent || 'var(--m3-primary)' }} aria-hidden="true" />
                <h3 className="m3-type-title-medium-emphasized truncate text-on-surface">{occurrence.item.name}</h3>
                <ItemDetails occurrence={occurrence} />
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {occurrence.item.category === 'task' && occurrence.status !== 'completed-past' && (
                  <M3IconButton
                    onClick={() => onMarkDone(occurrence.item.id, format(occurrence.date, 'yyyy-MM-dd'))}
                    aria-label={`Mark ${occurrence.item.name} done`}
                  >
                    <CheckCircle2 size={19} aria-hidden="true" />
                  </M3IconButton>
                )}
                {occurrence.status === 'completed-past' && <CheckCircle2 className="text-primary" size={19} aria-label="Completed" />}
                <M3IconButtonLink href={getEditHref(occurrence.item)} aria-label={`Edit ${occurrence.item.name}`}>
                  <Edit2 size={17} aria-hidden="true" />
                </M3IconButtonLink>
              </div>
            </li>
          ))}
        </M3List>
      )}
    </aside>
  )
}
