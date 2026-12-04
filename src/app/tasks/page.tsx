import { getReminders } from '@/app/actions/reminders'
import { TasksClient } from './TasksClient'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { RouteLoadError } from '@/components/ui/RouteLoadError'
import { redirect } from 'next/navigation'

export default async function TasksPage() {
  let items: ReminderItemWithDetails[]
  try {
    const all = await getReminders()
    items = all.filter(i => i.category === 'task')
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Unauthorized' || message.toLowerCase().includes('log in')) redirect('/login')
    return <RouteLoadError title="Could not load tasks" message={message || 'The task list could not be loaded.'} />
  }
  return <TasksClient initialItems={items} />
}
