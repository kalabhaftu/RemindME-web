'use client'

import { useState } from 'react'
import { ReminderOccurrence } from '@/utils/computed-fields'
import { getEditHref } from '@/lib/edit-links'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { snoozeReminder } from '@/app/actions/reminders'
import { M3ButtonGroup, M3IconButton } from '@/components/ui/Button'
import { M3IconButtonLink } from '@/components/ui/M3ButtonLink'
import { M3List } from '@/components/ui/List'
import { format, isToday, isTomorrow, differenceInDays } from 'date-fns'
import { Circle, Edit2, CheckCircle2, BellRing } from '@/components/ui/MaterialIcons'

interface UpcomingPanelProps {
  filter: '3d' | '7d' | 'month' | 'all'
  setFilter: (f: '3d' | '7d' | 'month' | 'all') => void
  now: Date
  occurrences: ReminderOccurrence[]
  onMarkDone: (id: string, date: string) => void
  onSnoozed?: () => void
}

const FILTERS = [
  { key: '3d', label: '3 days' },
  { key: '7d', label: '7 days' },
  { key: 'month', label: 'Month' },
  { key: 'all', label: 'All' },
] as const

function getRelativeTimeText(date: Date, now: Date) {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)

  if (isToday(target)) return 'Today'
  if (isTomorrow(target)) return 'Tomorrow'

  const days = differenceInDays(target, today)
  if (days > 0) return `In ${days} days`
  if (days < 0) return `${Math.abs(days)} days ago`
  return format(target, 'MMM d')
}

function ItemDetails({ occurrence }: { occurrence: ReminderOccurrence }) {
  const item = occurrence.item
  if (item.category === 'person' && item.person_details?.birthdate) {
    const birthYear = new Date(item.person_details.birthdate).getFullYear()
    const occurrenceYear = new Date(occurrence.date).getFullYear()
    const age = occurrenceYear - birthYear
    if (!Number.isFinite(age) || age <= 0) return null
    return <p className="m3-type-body-medium mt-1 text-on-surface-variant">Turns {age}</p>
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

  if (item.category === 'task') {
    return <p className="m3-type-body-medium mt-1 text-on-surface-variant">Due {format(occurrence.date, 'MMM d, yyyy')}</p>
  }
  return null
}

export function UpcomingPanel({ filter, setFilter, now, occurrences, onMarkDone, onSnoozed }: UpcomingPanelProps) {
  const [snoozing, setSnoozing] = useState<string | null>(null)
  const [snoozeError, setSnoozeError] = useState('')

  const handleSnooze = async (id: string, date: string) => {
    const key = `${id}-${date}`
    setSnoozing(key)
    setSnoozeError('')
    try {
      await snoozeReminder(id, date, 1)
      onSnoozed?.()
    } catch (error) {
      setSnoozeError(error instanceof Error ? error.message : 'Could not snooze this reminder. Please try again.')
    } finally {
      setSnoozing(null)
    }
  }

  return (
    <section className="grid gap-5" aria-label="Upcoming reminders">
      <M3ButtonGroup
        className="m3-upcoming-filter-group"
        aria-label="Filter upcoming reminders"
        value={filter}
        options={FILTERS.map((option) => ({ value: option.key, label: option.label }))}
        onChange={setFilter}
      />

      {snoozeError && <p role="alert" className="m3-form-error">{snoozeError}</p>}

      {occurrences.length === 0 ? (
        <div className="m3-card m3-empty-state">
          <Circle size={30} strokeWidth={1.7} aria-hidden="true" />
          <h3 className="m3-type-title-large-emphasized">All caught up</h3>
          <p>No upcoming reminders for this period.</p>
        </div>
      ) : (
        <M3List className="grid gap-3">
          {occurrences.map((occurrence, index) => {
            const date = format(occurrence.date, 'yyyy-MM-dd')
            const snoozeKey = `${occurrence.item.id}-${date}`
            return (
              <li key={`${occurrence.item.id}-${index}`} className="m3-card flex min-w-0 flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: occurrence.item.color_accent || 'var(--m3-primary)' }} aria-hidden="true" />
                    <span className="m3-type-label-large-emphasized text-primary">{getRelativeTimeText(occurrence.date, now)}</span>
                  </div>
                  <h3 className="m3-type-title-medium-emphasized truncate text-on-surface">{occurrence.item.name}</h3>
                  <ItemDetails occurrence={occurrence} />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {occurrence.item.category === 'task' && occurrence.status !== 'completed-past' && (
                    <M3IconButton
                      onClick={() => onMarkDone(occurrence.item.id, date)}
                      aria-label={`Mark ${occurrence.item.name} done`}
                      title="Mark done"
                    >
                      <CheckCircle2 size={20} aria-hidden="true" />
                    </M3IconButton>
                  )}
                  {occurrence.status === 'completed-past' ? (
                    <span className="grid h-11 w-11 place-items-center text-primary" role="img" aria-label="Completed">
                      <CheckCircle2 size={20} aria-hidden="true" />
                    </span>
                  ) : (
                    <M3IconButton
                      onClick={() => handleSnooze(occurrence.item.id, date)}
                      disabled={snoozing === snoozeKey}
                      aria-label={`Snooze ${occurrence.item.name} for one hour`}
                      title="Snooze one hour"
                    >
                      <BellRing size={19} aria-hidden="true" />
                    </M3IconButton>
                  )}
                  <M3IconButtonLink
                    href={getEditHref(occurrence.item)}
                    aria-label={`Edit ${occurrence.item.name}`}
                    title="Edit reminder"
                  >
                    <Edit2 size={18} aria-hidden="true" />
                  </M3IconButtonLink>
                </div>
              </li>
            )
          })}
        </M3List>
      )}
    </section>
  )
}
