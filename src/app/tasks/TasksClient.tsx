'use client'

import { useEffect, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import { AppShell, AddButton } from '@/components/AppShell'
import { TasksTable } from '@/components/tasks/TasksTable'
import { ReminderItemWithDetails } from '@/app/actions/reminders'

export function TasksClient({ initialItems }: { initialItems: ReminderItemWithDetails[] }) {
  const router = useRouter()
  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])

  useEffect(() => {
    const ch = supabase.channel('tasks').on('postgres_changes', { event: '*', schema: 'public', table: 'reminder_items' }, () => router.refresh()).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [router, supabase])

  const markDone = async (id: string, occurrenceDate: string) => {
    await supabase.from('escalation_state').upsert({
      reminder_item_id: id,
      occurrence_date: occurrenceDate,
      marked_done_at: new Date().toISOString(),
    }, { onConflict: 'reminder_item_id, occurrence_date' })
    router.refresh()
  }

  return (
    <AppShell title="Tasks" action={<AddButton href="/tasks/new" label="Add Task" />}>
      <h1 className="m3-page-title">Tasks</h1>
      <p className="m3-page-description">Keep chores, habits, and one-off to-dos with their due dates and repeat schedules.</p>
      <TasksTable items={initialItems} onMarkDone={markDone} />
    </AppShell>
  )
}
