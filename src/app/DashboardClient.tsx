'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { generateOccurrences } from '@/utils/computed-fields'
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameDay } from 'date-fns'
import { Calendar, CalendarView } from '@/components/Calendar'
import { UpcomingPanel } from '@/components/UpcomingPanel'
import { SelectedDayPanel } from '@/components/SelectedDayPanel'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { M3FabMenu } from '@/components/ui/M3FabMenu'
import { M3Snackbar } from '@/components/ui/M3Snackbar'
import { M3ButtonLink } from '@/components/ui/M3ButtonLink'
import { useInteractiveSpringValue } from '@/components/ui/useInteractiveSpringValue'
import { useLocalDayClock } from '@/lib/use-local-day-clock'
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return'
import { listenForReminderDataChanges } from '@/lib/reminder-realtime'

const QUICK_ADD = [
  { href: '/people/new', label: 'Person', icon: 'person_add' },
  { href: '/subscriptions/new', label: 'Subscription', icon: 'credit_card' },
  { href: '/tasks/new', label: 'Task', icon: 'add_task' },
  { href: '/holidays', label: 'Holiday', icon: 'event' },
]

type DashboardStat = { href: string; label: string; count: number; icon: string; tone: string }

function DashboardStatLink({ href, label, count, icon, tone }: DashboardStat) {
  const elementRef = useRef<HTMLAnchorElement>(null)
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-stat-card-lift',
    initialValue: () => 0,
    targetValue: (element) => element.matches(':hover') ? -2 : 0,
  })

  return (
    <Link ref={elementRef} href={href} className={`m3-stat-card m3-interactive-card m3-stat-card-${tone}`}>
      <span className="m3-stat-icon"><MaterialSymbol name={icon} size={24} weight={500} /></span>
      <span className="m3-stat-copy">
        <span className="m3-stat-count">{count}</span>
        <span className="m3-stat-label">{label}</span>
      </span>
    </Link>
  )
}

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
    const cEnd = endOfWeek(endOfMonth(calendarMonth))
    return generateOccurrences(reminders, cStart, cEnd, dashboardNow)
  }, [reminders, calendarMonth, dashboardNow])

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
      <div className="m3-dashboard-intro">
        <div>
          <p className="m3-eyebrow m3-type-label-large-emphasized">Your reminders</p>
          <h1 className="m3-page-title">Stay close to what matters</h1>
        </div>
      </div>

      <section className="m3-stat-grid" aria-label="Reminder totals">
        {[
          { href: '/people', label: 'People', count: stats.people, icon: 'group', tone: 'primary' },
          { href: '/subscriptions', label: 'Subscriptions', count: stats.subs, icon: 'credit_card', tone: 'secondary' },
          { href: '/tasks', label: 'Tasks', count: stats.tasks, icon: 'task_alt', tone: 'tertiary' },
        ].map((stat) => <DashboardStatLink key={stat.href} {...stat} />)}
      </section>

      <section className="m3-quick-actions" aria-label="Create a reminder">
        <h2 className="m3-section-kicker m3-type-title-medium-emphasized">Quick add</h2>
        <div className="m3-quick-action-list">
          {QUICK_ADD.map(({ href, label, icon }) => (
            <M3ButtonLink key={href} href={href} variant="outlined" className="m3-quick-action">
              <MaterialSymbol name={icon} size={22} weight={500} />
              <span>Add {label}</span>
            </M3ButtonLink>
          ))}
        </div>
      </section>

      <M3FabMenu />

      <div className="m3-dashboard-grid">
        <section className="m3-dashboard-upcoming" aria-labelledby="upcoming-heading">
          <div className="m3-section-heading-row">
            <div>
              <p className="m3-eyebrow m3-type-label-large-emphasized">What’s next</p>
              <h2 id="upcoming-heading" className="m3-section-heading">Upcoming reminders</h2>
            </div>
          </div>
          <UpcomingPanel
            filter={filter}
            setFilter={setFilter}
            now={dashboardNow}
            occurrences={upcomingOccurrences}
            onMarkDone={markDone}
            onSnoozed={() => router.refresh()}
          />
        </section>

        <aside className="m3-dashboard-calendar" aria-label="Calendar and selected day">
          <Calendar
            currentDate={calendarMonth}
            onMonthChange={setCalendarMonth}
            occurrences={calendarOccurrences}
            selectedDate={selectedDate}
            view={calendarView}
            onViewChange={setCalendarView}
            onSelectDate={(date) => {
              if (selectedDate && isSameDay(selectedDate, date)) setSelectedDate(undefined)
              else setSelectedDate(date)
            }}
          />
          {selectedDate && (
            <SelectedDayPanel
              date={selectedDate}
              occurrences={selectedDayOccurrences}
              onClose={() => setSelectedDate(undefined)}
              onMarkDone={markDone}
            />
          )}
        </aside>
      </div>

      <M3Snackbar message={toast?.message ?? ''} tone={toast?.type ?? 'info'} onDismiss={() => setToast(null)} />
    </AppShell>
  )
}
