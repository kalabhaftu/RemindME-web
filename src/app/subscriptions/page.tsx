import { getReminders } from '@/app/actions/reminders'
import { SubscriptionsClient } from './SubscriptionsClient'
import { RouteLoadError } from '@/components/ui/RouteLoadError'
import { redirect } from 'next/navigation'

export default async function SubscriptionsPage() {
  let items: Awaited<ReturnType<typeof getReminders>>
  try {
    const all = await getReminders()
    items = all.filter(i => i.category === 'subscription')
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Unauthorized' || message.toLowerCase().includes('log in')) redirect('/login')
    return <RouteLoadError title="Could not load subscriptions" message={message || 'The subscription list could not be loaded.'} />
  }
  return <SubscriptionsClient initialItems={items} initialNow={new Date().toISOString()} />
}
