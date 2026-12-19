import { getReminder, getReminders } from '@/app/actions/reminders'
import { notFound } from 'next/navigation'
import { SubscriptionDetailClient } from './SubscriptionDetailClient'

export default async function SubscriptionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [item, allItems] = await Promise.all([getReminder(id), getReminders()])
  if (!item || item.category !== 'subscription') notFound()
  return <SubscriptionDetailClient item={item} items={allItems.filter((candidate) => candidate.category === 'subscription')} />
}
