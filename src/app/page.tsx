import { getReminders } from './actions/reminders'
import DashboardClient from './DashboardClient'
import { redirect } from 'next/navigation'
import { RouteLoadError } from '@/components/ui/RouteLoadError'

export default async function Page() {
  let reminders: Awaited<ReturnType<typeof getReminders>>
  try {
    reminders = await getReminders()
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Unauthorized' || message.includes('log in')) {
      redirect('/login')
    }
    return <RouteLoadError title="Reminders could not be loaded" message={message || 'The reminder service returned an error.'} />
  }
  return <DashboardClient initialReminders={reminders} initialNow={new Date().toISOString()} />
}
