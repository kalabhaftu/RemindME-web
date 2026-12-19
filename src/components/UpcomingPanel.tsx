'use client'

import { useRouter } from 'next/navigation'
import { Card, Chip, Chips, IconButton, Tooltip } from 'material/react'
import { symbolMarkup } from './dashboard-icons'
import { useState } from 'react'
import { ReminderOccurrence } from '@/utils/computed-fields'
import { getEditHref } from '@/lib/edit-links'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { snoozeReminder } from '@/app/actions/reminders'
import { format, isToday, isTomorrow, differenceInDays } from 'date-fns'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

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
  const router = useRouter()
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
      <Chips selection="single" selection-required label="Filter upcoming reminders" value={filter} onChange={(event) => {
        const value = FILTERS.find(({ key }) => key === event.detail.value)
        if (value) setFilter(value.key)
      }}>
        {FILTERS.map(({ key, label }) => <Chip key={key} value={key} label={label} variant="filter" />)}
      </Chips>

      {snoozeError && <p role="alert" className="m3-form-error">{snoozeError}</p>}

      {occurrences.length === 0 ? (
        <Card variant="filled"><div className="m3-empty-state p-6">
          <MaterialSymbol name="radio_button_unchecked" size={30} aria-hidden="true" />
          <h3 className="m3-type-title-large-emphasized">All caught up</h3>
          <p>No upcoming reminders for this period.</p>
        </div></Card>
      ) : (
        <ul className="grid gap-3">
          {occurrences.map((occurrence, index) => {
            const date = format(occurrence.date, 'yyyy-MM-dd')
            const snoozeKey = `${occurrence.item.id}-${date}`
            return (
              <li key={`${occurrence.item.id}-${index}`}>
              <Card variant="filled"><div className="flex min-w-0 flex-wrap items-center justify-between gap-4 p-4">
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
                    <>
                      <IconButton
                        id={`mark-done-${occurrence.item.id}-${index}`}
                        onClick={() => onMarkDone(occurrence.item.id, date)}
                        aria-label={`Mark ${occurrence.item.name} done`}
                        icon={symbolMarkup("check_circle")} />
                      <Tooltip for={`mark-done-${occurrence.item.id}-${index}`} text="Mark done" />
                    </>
                  )}
                  {occurrence.status === 'completed-past' ? (
                    <span className="grid h-11 w-11 place-items-center text-primary" role="img" aria-label="Completed">
                      <MaterialSymbol name="check_circle" size={20} aria-hidden="true" />
                    </span>
                  ) : (
                    <>
                      <IconButton
                        id={`snooze-${occurrence.item.id}-${index}`}
                        onClick={() => handleSnooze(occurrence.item.id, date)}
                        disabled={snoozing === snoozeKey}
                        aria-label={`Snooze ${occurrence.item.name} for one hour`}
                        icon={symbolMarkup("snooze")} />
                      <Tooltip for={`snooze-${occurrence.item.id}-${index}`} text="Snooze one hour" />
                    </>
                  )}
                  <IconButton
                    id={`edit-reminder-${occurrence.item.id}-${index}`}
                    onClick={() => router.push(getEditHref(occurrence.item))}
                    aria-label={`Edit ${occurrence.item.name}`}
                  icon={symbolMarkup("edit")} />
                  <Tooltip for={`edit-reminder-${occurrence.item.id}-${index}`} text="Edit reminder" />
                </div>
              </div></Card>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
