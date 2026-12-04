import { getReminders } from '@/app/actions/reminders'
import { createClient } from '@/utils/supabase/server'
import { NotificationsClient } from './NotificationsClient'
import { RouteLoadError } from '@/components/ui/RouteLoadError'
import { redirect } from 'next/navigation'

export default async function NotificationsPage() {
  let reminders: Awaited<ReturnType<typeof getReminders>> = []
  let notifications: Array<{
    id: string
    title: string
    body: string | null
    read_at: string | null
    created_at: string
    reminder_item_id: string | null
  }> = []
  let loadErrorMessage: string | null = null

  try {
    const [loadedReminders, supabase] = await Promise.all([
      getReminders(),
      createClient(),
    ])
    reminders = loadedReminders

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError) throw authError

    if (user) {
      const { data, error } = await supabase
        .from('in_app_notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
      if (error) throw error
      if (data) notifications = data
    }
  } catch (error) {
    loadErrorMessage = error instanceof Error ? error.message : 'Notifications could not be loaded.'
    if (loadErrorMessage === 'Unauthorized' || loadErrorMessage.toLowerCase().includes('log in')) redirect('/login')
  }

  if (loadErrorMessage !== null) return <RouteLoadError title="Notifications are unavailable" message={loadErrorMessage} />
  return <NotificationsClient reminders={reminders} initialNotifications={notifications} />
}
