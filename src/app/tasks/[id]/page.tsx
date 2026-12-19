import { getReminder, getReminders } from '@/app/actions/reminders'
import { notFound } from 'next/navigation'
import { TaskDetailClient } from './TaskDetailClient'

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [item, allItems] = await Promise.all([getReminder(id), getReminders()])
  if (!item || item.category !== 'task') notFound()
  return <TaskDetailClient item={item} items={allItems.filter((candidate) => candidate.category === 'task')} />
}
