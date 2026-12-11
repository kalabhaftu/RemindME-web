import { getReminder, getReminders } from '@/app/actions/reminders'
import { notFound } from 'next/navigation'
import { PersonDetailClient } from './PersonDetailClient'

export default async function PersonDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [item, allItems] = await Promise.all([getReminder(id), getReminders()])
  if (!item || item.category !== 'person') notFound()
  return <PersonDetailClient item={item} items={allItems.filter((candidate) => candidate.category === 'person')} />
}
