'use client'

import { useState, useMemo, type ReactNode } from 'react'
import { format, addDays, isToday, isTomorrow, startOfDay, endOfDay } from 'date-fns'
import { CheckCheck, Check } from '@/components/ui/MaterialIcons'
import { AppShell } from '@/components/AppShell'
import { EmptyState } from '@/components/EmptyState'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { generateOccurrences, ReminderOccurrence } from '@/utils/computed-fields'
import { getEditHref } from '@/lib/edit-links'
import { cn } from '@/lib/cn'
import { M3List, M3ListItem, M3ListItemButton, M3ListItemLink } from '@/components/ui/List'
import { M3Tabs } from '@/components/ui/Tabs'
import { M3Button } from '@/components/ui/Button'

type InAppNotification = {
  id: string
  title: string
  body: string | null
  read_at: string | null
  created_at: string
  reminder_item_id: string | null
}

type Tab = 'upcoming' | 'in_app' | 'missed'

function groupOccurrences(occs: ReminderOccurrence[]) {
  const today: ReminderOccurrence[] = []
  const tomorrow: ReminderOccurrence[] = []
  const next3: ReminderOccurrence[] = []
  const next7: ReminderOccurrence[] = []
  const beyond7: ReminderOccurrence[] = []
  const missed: ReminderOccurrence[] = []
  const now = startOfDay(new Date())
  const day3 = endOfDay(addDays(now, 3))
  const day7 = endOfDay(addDays(now, 7))
  const day30 = endOfDay(addDays(now, 30))

  for (const occ of occs) {
    if (occ.status === 'missed-past') {
      missed.push(occ)
      continue
    }
    if (occ.status !== 'today' && occ.status !== 'upcoming') continue
    if (isToday(occ.date)) today.push(occ)
    else if (isTomorrow(occ.date)) tomorrow.push(occ)
    else if (occ.date <= day3) next3.push(occ)
    else if (occ.date <= day7) next7.push(occ)
    else if (occ.date <= day30) beyond7.push(occ)
  }
  return { today, tomorrow, next3, next7, beyond7, missed }
}

function OccurrenceSection({ title, items }: { title: string; items: ReminderOccurrence[] }) {
  if (items.length === 0) return null
  return (
    <section className="grid gap-3" aria-label={title}>
      <h3 className="m3-section-title">{title}</h3>
      <M3List className="grid gap-2">
        {items.map((occ, index) => (
          <M3ListItemLink key={`${occ.item.id}-${index}`} href={getEditHref(occ.item)} variant="card" className="m3-card m3-interactive-card flex items-center justify-between gap-4 p-4">
              <span className="min-w-0">
                <span className="m3-type-title-medium-emphasized block truncate text-on-surface">{occ.item.name}</span>
                <span className="m3-type-body-medium mt-1 block capitalize text-on-surface-variant">
                  {occ.item.category.replace('_', ' ')} · {format(occ.date, 'MMM d, yyyy')}
                </span>
              </span>
              <span className={cn('m3-chip shrink-0', occ.status === 'today' && 'bg-primary-container text-on-primary-container')}>
                {occ.status === 'today' ? 'Today' : format(occ.date, 'EEE')}
              </span>
          </M3ListItemLink>
        ))}
      </M3List>
    </section>
  )
}

export function NotificationsClient({
  reminders,
  initialNotifications,
}: {
  reminders: ReminderItemWithDetails[]
  initialNotifications: InAppNotification[]
}) {
  const [tab, setTab] = useState<Tab>('upcoming')
  const [notifications, setNotifications] = useState(initialNotifications)
  const [requestError, setRequestError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const occurrenceGroups = useMemo(() => {
    const today = startOfDay(new Date())
    const start = addDays(today, -30)
    const end = endOfDay(addDays(today, 30))
    return groupOccurrences(generateOccurrences(reminders, start, end))
  }, [reminders])

  const unread = notifications.filter((notification) => !notification.read_at).length

  const markAsRead = async (id: string) => {
    setBusyId(id)
    setRequestError('')
    try {
      const response = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!response.ok) throw new Error('Could not mark this notification as read.')
      setNotifications((current) => current.map((notification) => notification.id === id
        ? { ...notification, read_at: new Date().toISOString() }
        : notification))
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not update the notification.')
    } finally {
      setBusyId(null)
    }
  }

  const markAllRead = async () => {
    setBusyId('all')
    setRequestError('')
    try {
      const response = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
      if (!response.ok) throw new Error('Could not mark notifications as read.')
      const readAt = new Date().toISOString()
      setNotifications((current) => current.map((notification) => notification.read_at
        ? notification
        : { ...notification, read_at: readAt }))
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not update notifications.')
    } finally {
      setBusyId(null)
    }
  }

  const tabs: { value: Tab; label: ReactNode }[] = [
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'in_app', label: <span className="inline-flex items-center gap-2">In-app{unread > 0 && <span className="m3-tab-count">{unread}</span>}</span> },
    { value: 'missed', label: <span className="inline-flex items-center gap-2">Missed{occurrenceGroups.missed.length > 0 && <span className="m3-tab-count">{occurrenceGroups.missed.length}</span>}</span> },
  ]

  return (
    <AppShell title="Notifications">
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <header>
          <h1 className="m3-page-title">Notifications</h1>
          <p className="m3-page-description">Review upcoming reminders, missed dates, and in-app updates.</p>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <M3Tabs className="w-fit" aria-label="Notification views" idPrefix="notifications" value={tab} options={tabs} onChange={setTab} />
          {tab === 'in_app' && unread > 0 && (
            <M3Button type="button" variant="text" disabled={busyId === 'all'} onClick={markAllRead}>
              <CheckCheck size={18} aria-hidden="true" /> {busyId === 'all' ? 'Updating…' : 'Mark all read'}
            </M3Button>
          )}
        </div>

        {requestError && <p role="alert" className="m3-form-error">{requestError}</p>}

        <div role="tabpanel" id="notifications-panel-upcoming" aria-labelledby="notifications-tab-upcoming" tabIndex={0} hidden={tab !== 'upcoming'}>
          <div className="grid gap-6">
            <OccurrenceSection title="Today" items={occurrenceGroups.today} />
            <OccurrenceSection title="Tomorrow" items={occurrenceGroups.tomorrow} />
            <OccurrenceSection title="Next 3 days" items={occurrenceGroups.next3} />
            <OccurrenceSection title="Next 7 days" items={occurrenceGroups.next7} />
            <OccurrenceSection title="Beyond 7 days" items={occurrenceGroups.beyond7} />
            {occurrenceGroups.today.length + occurrenceGroups.tomorrow.length + occurrenceGroups.next3.length + occurrenceGroups.next7.length + occurrenceGroups.beyond7.length === 0 && (
              <div className="m3-card"><EmptyState kind="notifications" message="No upcoming reminders for the next 30 days." /></div>
            )}
          </div>
        </div>

        <div role="tabpanel" id="notifications-panel-in_app" aria-labelledby="notifications-tab-in_app" tabIndex={0} hidden={tab !== 'in_app'}>
          {notifications.length === 0 ? (
            <div className="m3-card"><EmptyState kind="notifications" message="No in-app notifications yet." /></div>
          ) : (
            <M3List variant="segmented" aria-label="In-app notifications">
              {notifications.map((notification) => {
                const rowProps = {
                  lines: notification.body ? 3 as const : 2 as const,
                  className: `min-w-0 items-start${notification.read_at ? '' : ' border-primary/40 bg-primary-container/20'}`,
                  headline: <span className={`m3-type-title-medium-emphasized truncate ${notification.read_at ? 'text-on-surface-variant' : 'text-on-surface'}`}>{notification.title}</span>,
                  supportingText: (
                    <>
                      {notification.body && <span className="m3-type-body-medium block text-on-surface-variant">{notification.body}</span>}
                      <time className="m3-type-label-medium mt-2 block text-on-surface-variant" dateTime={notification.created_at}>
                        {format(new Date(notification.created_at), 'MMM d, yyyy · HH:mm')}
                      </time>
                    </>
                  ),
                }

                if (!notification.read_at) {
                  return (
                    <M3ListItemButton key={notification.id} {...rowProps} disabled={busyId === notification.id}
                      onClick={() => markAsRead(notification.id)} aria-label={`Mark ${notification.title} as read`}
                      trailing={<Check size={19} aria-hidden="true" />}>
                      {null}
                    </M3ListItemButton>
                  )
                }

                return <M3ListItem key={notification.id} {...rowProps}>{null}</M3ListItem>
              })}
            </M3List>
          )}
        </div>

        <div role="tabpanel" id="notifications-panel-missed" aria-labelledby="notifications-tab-missed" tabIndex={0} hidden={tab !== 'missed'}>
          {occurrenceGroups.missed.length === 0
            ? <div className="m3-card"><EmptyState kind="notifications" message="No reminders missed in the last 30 days." /></div>
            : <OccurrenceSection title="Missed in the last 30 days" items={occurrenceGroups.missed} />}
        </div>
      </div>
    </AppShell>
  )
}
