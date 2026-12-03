import { getReminders } from '@/app/actions/reminders'
import { TasksClient } from './TasksClient'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import Link from 'next/link'

export default async function TasksPage() {
  let items: ReminderItemWithDetails[]
  try {
    const all = await getReminders()
    items = all.filter(i => i.category === 'task')
  } catch {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl items-center p-6">
        <section className="m3-card w-full p-6" role="alert">
          <h1 className="m3-section-title">Could not load tasks</h1>
          <p className="mt-3 text-sm text-on-surface-variant">Database Error: Please run <code>npx supabase db push</code> to create your database tables.</p>
          <Link href="/" className="m3-button m3-button-tonal mt-5">Back to RemindME</Link>
        </section>
      </main>
    )
  }
  return <TasksClient initialItems={items} />
}
