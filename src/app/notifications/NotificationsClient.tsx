'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { format, addDays, isToday, isTomorrow, startOfDay, endOfDay } from 'date-fns'
import { AppShell } from '@/components/AppShell'
import { EmptyState } from '@/components/EmptyState'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { generateOccurrences, ReminderOccurrence } from '@/utils/computed-fields'
import { getEditHref } from '@/lib/edit-links'
import { symbolMarkup } from '@/components/dashboard-icons'
import { Button, Card, List, ListItem, Tab, Tabs } from 'material/react'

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
  const router = useRouter()
  if (items.length === 0) return null
  return (
    <section className="grid gap-3" aria-label={title}>
      <h3 className="m3-section-title">{title}</h3>
      <List className="grid gap-2">
        {items.map((occ, index) => (
          <ListItem
            key={`${occ.item.id}-${index}`}
            kind="button"
            headline={occ.item.name}
            supportingText={`${occ.item.category.replace('_', ' ')} · ${format(occ.date, 'MMM d, yyyy')}`}
            trailingText={occ.status === 'today' ? 'Today' : format(occ.date, 'EEE')}
            onClick={() => router.push(getEditHref(occ.item))}
          />
        ))}
      </List>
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

  return (
    <AppShell title="Notifications">
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <header>
          <h1 className="sr-only">Notifications</h1>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            className="w-fit"
            aria-label="Notification views"
            value={tab}
            onChange={(event) => {
              const value = event.detail.value
              if (value === 'upcoming' || value === 'in_app' || value === 'missed') setTab(value)
            }}
          >
            <Tab value="upcoming" label="Upcoming" />
            <Tab value="in_app" label="In-app" badge={unread > 0 ? String(unread) : undefined} />
            <Tab value="missed" label="Missed" badge={occurrenceGroups.missed.length > 0 ? String(occurrenceGroups.missed.length) : undefined} />
          </Tabs>
          {tab === 'in_app' && unread > 0 && (
            <Button type="button" variant="text" icon={symbolMarkup('done_all', 18)} disabled={busyId === 'all'} onClick={markAllRead}>
              {busyId === 'all' ? 'Updating…' : 'Mark all read'}
            </Button>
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
              <Card variant="filled" fullWidth><div className="-m-4"><EmptyState kind="notifications" message="No upcoming reminders for the next 30 days." /></div></Card>
            )}
          </div>
        </div>

        <div role="tabpanel" id="notifications-panel-in_app" aria-labelledby="notifications-tab-in_app" tabIndex={0} hidden={tab !== 'in_app'}>
          {notifications.length === 0 ? (
            <Card variant="filled" fullWidth><div className="-m-4"><EmptyState kind="notifications" message="No in-app notifications yet." /></div></Card>
          ) : (
            <List aria-label="In-app notifications">
              {notifications.map((notification) => {
                const timestamp = format(new Date(notification.created_at), 'MMM d, yyyy · HH:mm')
                const supporting = notification.body ? `${notification.body} · ${timestamp}` : timestamp
                if (!notification.read_at) {
                  return (
                    <ListItem
                      key={notification.id}
                      kind="button"
                      headline={notification.title}
                      supportingText={supporting}
                      selected
                      disabled={busyId === notification.id}
                      aria-label={`Mark ${notification.title} as read`}
                      trailingIcon={symbolMarkup('check', 19)}
                      onClick={() => markAsRead(notification.id)}
                    />
                  )
                }

                return (
                  <ListItem
                    key={notification.id}
                    headline={notification.title}
                    supportingText={supporting}
                  />
                )
              })}
            </List>
          )}
        </div>

        <div role="tabpanel" id="notifications-panel-missed" aria-labelledby="notifications-tab-missed" tabIndex={0} hidden={tab !== 'missed'}>
          {occurrenceGroups.missed.length === 0
            ? <Card variant="filled" fullWidth><div className="-m-4"><EmptyState kind="notifications" message="No reminders missed in the last 30 days." /></div></Card>
            : <OccurrenceSection title="Missed in the last 30 days" items={occurrenceGroups.missed} />}
        </div>
      </div>
    </AppShell>
  )
}
