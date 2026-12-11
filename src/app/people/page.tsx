import { getReminders } from '@/app/actions/reminders'
import { PeopleClient } from './PeopleClient'
import { RouteLoadError } from '@/components/ui/RouteLoadError'
import { redirect } from 'next/navigation'

export default async function PeoplePage() {
  let items = []
  try {
    const all = await getReminders()
    items = all.filter(i => i.category === 'person')
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Unauthorized' || message.toLowerCase().includes('log in')) redirect('/login')
    return <RouteLoadError title="Could not load people" message={message || 'The people list could not be loaded.'} />
  }
  return <PeopleClient initialItems={items} initialNow={new Date().toISOString()} />
}
