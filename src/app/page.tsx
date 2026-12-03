import { getReminders } from './actions/reminders'
import DashboardClient from './DashboardClient'
import { redirect } from 'next/navigation'
import { AlertCircle } from 'lucide-react'

export default async function Page() {
  let reminders: any[] = []
  try {
    reminders = await getReminders()
  } catch (error: any) {
    if (error?.message === 'Unauthorized' || error?.message?.includes('log in')) {
      redirect('/login')
    }
    return (
      <main className="m3-system-state">
        <section className="m3-card m3-system-state-card" role="alert" aria-labelledby="dashboard-error-heading">
          <div className="m3-system-state-icon m3-system-state-icon-error" aria-hidden="true"><AlertCircle size={28} /></div>
          <h1 id="dashboard-error-heading" className="m3-section-heading">Reminders could not be loaded</h1>
          <p className="m3-system-state-description">{error?.message || 'An unexpected error occurred.'}</p>
        </section>
      </main>
    )
  }
  return <DashboardClient initialReminders={reminders} />
}
