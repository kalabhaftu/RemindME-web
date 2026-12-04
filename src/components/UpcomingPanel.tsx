'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ReminderOccurrence } from '@/utils/computed-fields'
import { getEditHref } from '@/lib/edit-links'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { snoozeReminder } from '@/app/actions/reminders'
import { M3ButtonGroup } from '@/components/ui/Button'
import { M3List } from '@/components/ui/List'
import { format, isToday, isTomorrow, differenceInDays } from 'date-fns'
import { Circle, Edit2, CheckCircle2, BellRing } from 'lucide-react'

interface UpcomingPanelProps {
  filter: '3d' | '7d' | 'month' | 'all'
  setFilter: (f: '3d' | '7d' | 'month' | 'all') => void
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

function getRelativeTimeText(date: Date) {
  const today = new Date()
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
    return <p className="mt-1 text-sm text-on-surface-variant">Turns {age}</p>
  }

  if (item.category === 'subscription' && item.subscription_details) {
    const subscription = item.subscription_details
    return (
      <div className="mt-2 flex items-center gap-2 text-sm text-on-surface-variant">
        {subscription.logo_url && <ResilientBrandImage name={item.name} src={subscription.logo_url} size="sm" />}
        <span>{subscription.billing_currency} {subscription.billing_amount} / {subscription.cycle}</span>
      </div>
    )
  }

  if (item.category === 'task') {
    return <p className="mt-1 text-sm text-on-surface-variant">Due {format(occurrence.date, 'MMM d, yyyy')}</p>
  }
  return null
}

export function UpcomingPanel({ filter, setFilter, occurrences, onMarkDone, onSnoozed }: UpcomingPanelProps) {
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
        className="w-fit"
        aria-label="Filter upcoming reminders"
        value={filter}
        options={FILTERS.map((option) => ({ value: option.key, label: option.label }))}
        onChange={setFilter}
      />

      {snoozeError && <p role="alert" className="m3-form-error">{snoozeError}</p>}

      {occurrences.length === 0 ? (
        <div className="m3-card m3-empty-state">
          <Circle size={30} strokeWidth={1.7} aria-hidden="true" />
          <h3>All caught up</h3>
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
                    <span className="text-sm font-medium text-primary">{getRelativeTimeText(occurrence.date)}</span>
                  </div>
                  <h3 className="truncate text-base font-semibold text-on-surface">{occurrence.item.name}</h3>
                  <ItemDetails occurrence={occurrence} />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {occurrence.item.category === 'task' && occurrence.status !== 'completed-past' && (
                    <button
                      type="button"
                      onClick={() => onMarkDone(occurrence.item.id, date)}
                      className="m3-icon-button"
                      aria-label={`Mark ${occurrence.item.name} done`}
                      title="Mark done"
                    >
                      <CheckCircle2 size={20} aria-hidden="true" />
                    </button>
                  )}
                  {occurrence.status === 'completed-past' ? (
                    <span className="grid h-11 w-11 place-items-center text-primary" aria-label="Completed">
                      <CheckCircle2 size={20} aria-hidden="true" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSnooze(occurrence.item.id, date)}
                      disabled={snoozing === snoozeKey}
                      className="m3-icon-button"
                      aria-label={`Snooze ${occurrence.item.name} for one hour`}
                      title="Snooze one hour"
                    >
                      <BellRing size={19} aria-hidden="true" />
                    </button>
                  )}
                  <Link
                    href={getEditHref(occurrence.item)}
                    className="m3-icon-button"
                    aria-label={`Edit ${occurrence.item.name}`}
                    title="Edit reminder"
                  >
                    <Edit2 size={18} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            )
          })}
        </M3List>
      )}
    </section>
  )
}
