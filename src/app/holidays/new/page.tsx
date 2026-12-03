'use client'

import { useState, useEffect } from 'react'
import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, useDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'

function NewCustomHolidayForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultPrefs = useDefaultPrefs()
  const [prefsMatrix, setPrefsMatrix] = useState(defaultPrefs)

  useEffect(() => { setPrefsMatrix(defaultPrefs) }, [defaultPrefs])

  const [name, setName] = useState(() => searchParams.get('name') ?? '')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState(() => searchParams.get('notes') ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !date) {
      setError('Name and date are required.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await createReminder({
        name: name.trim(),
        category: 'custom_holiday',
        notes: notes || undefined,
        holiday_details: {
          holiday_date: date,
          is_custom: true,
          holiday_key: `custom-${Date.now()}`,
          country_code: 'CUSTOM'
        },
        recurrence_rules: {
          frequency: 'yearly',
          interval_count: 1,
          ends: 'never',
        },
        notification_preferences: prefsMatrixToPayload(prefsMatrix),
      })
      router.push('/holidays')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create holiday')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell title="Add Custom Event">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/holidays" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to Holidays
        </Link>

        <h1 className="m3-page-title mb-1">Add a custom event</h1>
        <p className="text-sm text-on-surface-variant mb-8">Create your own repeating events like Anniversaries or Graduations.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>
          )}

          <section className="m3-card grid gap-5 p-5">
            <div>
              <label htmlFor="holiday-name" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Event name *</label>
              <input
                id="holiday-name"
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Event name"
                className="m3-field w-full rounded-lg px-4 py-3 text-on-surface placeholder:text-on-surface-variant placeholder:opacity-70"
              />
            </div>

            <div>
              <label htmlFor="holiday-date" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Date *</label>
              <input
                id="holiday-date"
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3 text-on-surface"
              />
            </div>

            <div>
              <label htmlFor="holiday-notes" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Notes</label>
              <textarea
                id="holiday-notes"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
                placeholder="Gift ideas, plans..."
                className="m3-field w-full resize-none rounded-lg px-4 py-3 text-on-surface placeholder:text-on-surface-variant placeholder:opacity-70"
              />
            </div>
          </section>

          <section className="m3-card grid gap-5 p-5">
            <h3 className="text-sm uppercase tracking-wide font-medium text-on-surface-variant">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <button
            type="submit"
            disabled={loading}
            className="m3-button w-full disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Add Event'}
          </button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewCustomHolidayPage() {
  return (
    <Suspense fallback={<AppShell title="Add Custom Event"><div className="m3-loading-state" role="status">Loading form…</div></AppShell>}>
      <NewCustomHolidayForm />
    </Suspense>
  )
}
