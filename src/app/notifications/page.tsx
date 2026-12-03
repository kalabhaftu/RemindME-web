import { getReminders } from '@/app/actions/reminders'
import { createClient } from '@/utils/supabase/server'
import { NotificationsClient } from './NotificationsClient'
import { AlertCircle } from 'lucide-react'

export default async function NotificationsPage() {
  try {
    const [reminders, supabase] = await Promise.all([
      getReminders(),
      createClient(),
    ])

    const { data: { user } } = await supabase.auth.getUser()
    let notifications: Array<{
      id: string
      title: string
      body: string | null
      read_at: string | null
      created_at: string
      reminder_item_id: string | null
    }> = []

    if (user) {
      const { data } = await supabase
        .from('in_app_notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)
      if (data) notifications = data
    }

    return <NotificationsClient reminders={reminders} initialNotifications={notifications} />
  } catch {
    return (
      <main className="m3-system-state">
        <section className="m3-card m3-system-state-card" role="alert" aria-labelledby="notifications-error-heading">
          <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true"><AlertCircle size={28} /></div>
          <h1 id="notifications-error-heading" className="m3-section-heading">Notifications are unavailable</h1>
          <p className="m3-system-state-description">The database could not load this view. Check the database setup and try again.</p>
        </section>
      </main>
    )
  }
}
