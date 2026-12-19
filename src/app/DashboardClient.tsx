'use client'

import { useState, useEffect, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, FabMenu, FabMenuItem, Snackbar } from 'material/react'
import { symbolMarkup } from '@/components/dashboard-icons'

import styles from './DashboardClient.module.css'
import { generateOccurrences } from '@/utils/computed-fields'
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameDay } from 'date-fns'
import { Calendar, CalendarView } from '@/components/Calendar'
import { UpcomingPanel } from '@/components/UpcomingPanel'
import { SelectedDayPanel } from '@/components/SelectedDayPanel'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { useLocalDayClock } from '@/lib/use-local-day-clock'
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return'
import { listenForReminderDataChanges } from '@/lib/reminder-realtime'

const QUICK_ADD = [
  { href: '/people/new', label: 'Person', icon: 'person_add' },
  { href: '/subscriptions/new', label: 'Subscription', icon: 'credit_card' },
  { href: '/tasks/new', label: 'Task', icon: 'add_task' },
  { href: '/holidays', label: 'Holiday', icon: 'event' },
]

export default function DashboardClient({ initialReminders, initialNow }: { initialReminders: ReminderItemWithDetails[]; initialNow: string }) {
  const reminders = initialReminders
  const [filter, setFilter] = useState<'3d' | '7d' | 'month' | 'all'>('7d')
  const dashboardNow = useLocalDayClock(initialNow)
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(initialNow))
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [calendarView, setCalendarView] = useState<CalendarView>('month')
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)

  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])
  const router = useRouter()
  useRefreshOnReturn(() => router.refresh())

  useEffect(() => {
    const channel = listenForReminderDataChanges(
      supabase.channel('public:reminder_items'),
      () => router.refresh(),
    )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') router.refresh()
      })
    return () => { supabase.removeChannel(channel) }
  }, [router, supabase])

  const markDone = async (id: string, occurrenceDate: string) => {
    const { error } = await supabase.from('escalation_state').upsert({
      reminder_item_id: id,
      occurrence_date: occurrenceDate,
      marked_done_at: new Date().toISOString()
    }, { onConflict: 'reminder_item_id, occurrence_date' })
    if (error) showToast('Error marking done: ' + error.message, 'error')
    else {
      showToast('Marked as done', 'success')
      router.refresh()
    }
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
  }

  const calendarOccurrences = useMemo(() => {
    const cStart = startOfWeek(startOfMonth(calendarMonth))
    const cEnd = calendarView === 'agenda' ? addDays(calendarMonth, 14) : endOfWeek(endOfMonth(calendarMonth))
    return generateOccurrences(reminders, cStart, cEnd, dashboardNow)
  }, [reminders, calendarMonth, calendarView, dashboardNow])

  const upcomingOccurrences = useMemo(() => {
    const today = new Date(dashboardNow)
    today.setHours(0,0,0,0)
    let end: Date;
    if (filter === '3d') {
      end = addDays(today, 3)
    } else if (filter === '7d') {
      end = addDays(today, 7)
    } else if (filter === 'month') {
      end = endOfMonth(today)
    } else {
      end = addDays(today, 365) // all
    }
    end.setHours(23,59,59,999)

    const occs = generateOccurrences(reminders, today, end, dashboardNow)
    return occs.filter(o => o.status === 'today' || o.status === 'upcoming' || o.status === 'completed-past' || o.status === 'missed-past')
  }, [reminders, filter, dashboardNow])

  const selectedDayOccurrences = useMemo(() => {
    if (!selectedDate) return []
    const start = new Date(selectedDate)
    start.setHours(0,0,0,0)
    const end = new Date(selectedDate)
    end.setHours(23,59,59,999)
    return generateOccurrences(reminders, start, end, dashboardNow)
  }, [reminders, selectedDate, dashboardNow])

  const stats = useMemo(() => ({
    people: reminders.filter(r => r.category === 'person').length,
    subs: reminders.filter(r => r.category === 'subscription').length,
    tasks: reminders.filter(r => r.category === 'task').length,
  }), [reminders])

  return (
    <AppShell title="Home">
      <div className={styles.dashboard}>
        <section className={styles.stats} aria-label="Reminder totals">
          {[
            { href: '/people', label: 'People', count: stats.people, tone: 'primary' },
            { href: '/subscriptions', label: 'Subscriptions', count: stats.subs, tone: 'tertiary' },
            { href: '/tasks', label: 'Tasks', count: stats.tasks, tone: 'secondary' },
          ].map(({ href, label, count, tone }) => (
            <Card key={href} variant="filled" className={styles.stat} data-tone={tone}>
              <Link href={href} className={styles.statLink}>
                <strong className="m3-type-headline-small-emphasized">{count}</strong>
                <span className="m3-type-label-medium max-w-full truncate px-1">{label}</span>
              </Link>
            </Card>
          ))}
        </section>



        <div className={styles.content}>
          <div className={styles.calendar}>
            <Calendar              currentDate={calendarMonth}              onMonthChange={setCalendarMonth}              occurrences={calendarOccurrences}              selectedDate={selectedDate}              view={calendarView}              onViewChange={setCalendarView}              onSelectDate={(date) => {                if (selectedDate && isSameDay(selectedDate, date)) setSelectedDate(undefined)                else setSelectedDate(date)              }}            />            {selectedDate && (              <SelectedDayPanel                date={selectedDate}                occurrences={selectedDayOccurrences}                onClose={() => setSelectedDate(undefined)}                onMarkDone={markDone}              />            )}
          </div>
          <section className={styles.upcoming} aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="m3-type-title-large-emphasized">Upcoming</h2>
            <UpcomingPanel              filter={filter}              setFilter={setFilter}              now={dashboardNow}              occurrences={upcomingOccurrences}              onMarkDone={markDone}              onSnoozed={() => router.refresh()}            />
          </section>
        </div>
      </div>

      <FabMenu className={styles.fab} icon={symbolMarkup('add')} ariaLabel="Create reminder" presentation="list" onSelect={(event) => router.push(event.detail.value)}>
        {QUICK_ADD.map(({ href, label, icon }) => (
          <FabMenuItem key={href} value={href === '/holidays' ? '/holidays/new' : href} label={label === 'Holiday' ? 'Add custom event' : `Add ${label.toLowerCase()}`} icon={symbolMarkup(icon)} />
        ))}
      </FabMenu>
      <Snackbar message={toast?.message ?? ''} open={Boolean(toast)} dismissible onClose={() => setToast(null)} />
    </AppShell>
  )
}
