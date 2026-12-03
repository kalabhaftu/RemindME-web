'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Users, CreditCard, CheckSquare, Gift } from 'lucide-react'
import { generateOccurrences } from '@/utils/computed-fields'
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameDay } from 'date-fns'
import { Calendar, CalendarView } from '@/components/Calendar'
import { UpcomingPanel } from '@/components/UpcomingPanel'
import { SelectedDayPanel } from '@/components/SelectedDayPanel'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'

const QUICK_ADD = [
  { href: '/people/new', label: 'Person', icon: Users },
  { href: '/subscriptions/new', label: 'Subscription', icon: CreditCard },
  { href: '/tasks/new', label: 'Task', icon: CheckSquare },
  { href: '/holidays', label: 'Holiday', icon: Gift },
]

export default function DashboardClient({ initialReminders }: { initialReminders: ReminderItemWithDetails[] }) {
  const [reminders, setReminders] = useState<ReminderItemWithDetails[]>(initialReminders)
  const [filter, setFilter] = useState<'3d' | '7d' | 'month' | 'all'>('7d')
  const [calendarMonth, setCalendarMonth] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [calendarView, setCalendarView] = useState<CalendarView>('month')
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)

  const supabaseRef = useRef<ReturnType<typeof createBrowserClient> | null>(null)
  if (!supabaseRef.current) {
    supabaseRef.current = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  const supabase = supabaseRef.current
  const router = useRouter()

  useEffect(() => { setReminders(initialReminders) }, [initialReminders])

  useEffect(() => {
    const channel = supabase
      .channel('public:reminder_items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reminder_items' }, () => router.refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'person_details' }, () => router.refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscription_details' }, () => router.refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_details' }, () => router.refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'holiday_details' }, () => router.refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'escalation_state' }, () => router.refresh())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [router])

  const markDone = async (id: string, occurrenceDate: string) => {
    const { error } = await supabase.from('escalation_state').upsert({
      reminder_item_id: id,
      occurrence_date: occurrenceDate,
      marked_done_at: new Date().toISOString()
    }, { onConflict: 'reminder_item_id, occurrence_date' })
    if (error) showToast('Error marking done: ' + error.message, 'error')
    else showToast('Marked as done', 'success')
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const calendarOccurrences = useMemo(() => {
    const cStart = startOfWeek(startOfMonth(calendarMonth))
    const cEnd = endOfWeek(endOfMonth(calendarMonth))
    return generateOccurrences(reminders, cStart, cEnd)
  }, [reminders, calendarMonth])

  const upcomingOccurrences = useMemo(() => {
    const today = new Date()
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

    const occs = generateOccurrences(reminders, today, end)
    return occs.filter(o => o.status === 'today' || o.status === 'upcoming' || o.status === 'completed-past' || o.status === 'missed-past')
  }, [reminders, filter])

  const selectedDayOccurrences = useMemo(() => {
    if (!selectedDate) return []
    const start = new Date(selectedDate)
    start.setHours(0,0,0,0)
    const end = new Date(selectedDate)
    end.setHours(23,59,59,999)
    return generateOccurrences(reminders, start, end)
  }, [reminders, selectedDate])

  const stats = useMemo(() => ({
    people: reminders.filter(r => r.category === 'person').length,
    subs: reminders.filter(r => r.category === 'subscription').length,
    tasks: reminders.filter(r => r.category === 'task').length,
  }), [reminders])

  return (
    <AppShell title="Home">
      <div className="m3-dashboard-intro">
        <div>
          <p className="m3-overline">Your reminders</p>
          <h1 className="m3-page-title">Stay close to what matters</h1>
        </div>
      </div>

      <section className="m3-stat-grid" aria-label="Reminder totals">
        {[
          { href: '/people', label: 'People', count: stats.people, icon: Users, tone: 'primary' },
          { href: '/subscriptions', label: 'Subscriptions', count: stats.subs, icon: CreditCard, tone: 'secondary' },
          { href: '/tasks', label: 'Tasks', count: stats.tasks, icon: CheckSquare, tone: 'tertiary' },
        ].map(({ href, label, count, icon: Icon, tone }) => (
          <Link key={href} href={href} className={`m3-stat-card m3-stat-card-${tone}`}>
            <span className="m3-stat-icon"><Icon size={20} strokeWidth={1.9} aria-hidden="true" /></span>
            <span className="m3-stat-copy">
              <span className="m3-stat-count">{count}</span>
              <span className="m3-stat-label">{label}</span>
            </span>
          </Link>
        ))}
      </section>

      <section className="m3-quick-actions" aria-label="Create a reminder">
        <h2 className="m3-section-kicker">Quick add</h2>
        <div className="m3-quick-action-list">
          {QUICK_ADD.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="m3-button m3-button-outlined m3-quick-action">
              <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
              <span>Add {label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="m3-dashboard-grid">
        <section className="m3-dashboard-upcoming" aria-labelledby="upcoming-heading">
          <div className="m3-section-heading-row">
            <div>
              <p className="m3-overline">What’s next</p>
              <h2 id="upcoming-heading" className="m3-section-heading">Upcoming reminders</h2>
            </div>
          </div>
          <UpcomingPanel
            filter={filter}
            setFilter={setFilter}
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

      {toast && (
        <div className={`m3-toast${toast.type === 'error' ? ' m3-toast-error' : ' m3-toast-success'}`} role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'}>
          {toast.message}
        </div>
      )}
    </AppShell>
  )
}
