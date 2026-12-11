'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getReminder, ReminderItemWithDetails, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { M3DateField } from '@/components/ui/M3DateField'
import { M3TextField } from '@/components/ui/M3TextField'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { M3Button } from '@/components/ui/Button'
import { prefsFromItem } from '@/lib/prefs-utils'

export default function EditCustomHolidayPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [pageError, setPageError] = useState('')
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    let active = true
    void params.then(({ id }) => getReminder(id)).then(data => {
      if (!active) return
      if (!data || data.category !== 'custom_holiday' || !data.holiday_details) {
        setPageError('This custom event could not be found.')
        return
      }
      setItem(data)
      setName(data.name)
      setDate(data.holiday_details.holiday_date)
      setNotes(data.notes ?? '')
      setPrefsMatrix(prefsFromItem(data))
    }).catch(error => {
      if (active) setPageError(error instanceof Error ? error.message : 'This custom event could not be loaded.')
    })
    return () => { active = false }
  }, [params])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!item?.holiday_details || !prefsMatrix) return
    if (!name.trim() || !date) {
      setSubmitError('Event name and date are required.')
      return
    }

    setLoading(true)
    setSubmitError('')
    try {
      await updateReminder(item.id, {
        name: name.trim(),
        // Send an empty string explicitly so users can clear existing notes.
        notes,
        holiday_details: {
          ...item.holiday_details,
          holiday_date: date,
          is_custom: item.holiday_details.is_custom ?? true,
        },
        // Recompute the next occurrence after a date change while preserving
        // the item's existing recurrence settings.
        recurrence_rules: item.recurrence_rules ? {
          frequency: item.recurrence_rules.frequency,
          interval_count: item.recurrence_rules.interval_count ?? 1,
          ends: item.recurrence_rules.ends,
          ends_value: item.recurrence_rules.ends_value ?? undefined,
        } : {
          frequency: 'yearly',
          interval_count: 1,
          ends: 'never',
        },
        notification_preferences: prefsMatrixToPayload(prefsMatrix),
      })
      router.push('/holidays')
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Failed to update custom event.')
    } finally {
      setLoading(false)
    }
  }

  if (!item || !prefsMatrix) {
    return (
      <AppShell title="Edit Custom Event">
        <div className="mx-auto w-full max-w-3xl">
          <Link href="/holidays" className="mb-8 inline-flex items-center gap-2 text-sm text-on-surface-variant transition-colors hover:text-on-surface">
            <ArrowLeft size={16} /> Back to Holidays
          </Link>
          {pageError ? (
            <section className="m3-card grid gap-4 p-5" role="alert">
              <p className="text-on-error-container">{pageError}</p>
              <M3Button variant="outlined" onClick={() => router.push('/holidays')}>Return to Holidays</M3Button>
            </section>
          ) : (
            <div className="m3-loading-state" role="status">Loading custom event…</div>
          )}
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Custom Event">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/holidays" className="mb-8 inline-flex items-center gap-2 text-sm text-on-surface-variant transition-colors hover:text-on-surface">
          <ArrowLeft size={16} /> Back to Holidays
        </Link>

        <h1 className="m3-page-title mb-1">Edit custom event</h1>
        <p className="mb-8 text-sm text-on-surface-variant">Update the event details and its reminder preferences.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {submitError && <div role="alert" className="rounded-lg border border-error bg-error-container p-3 text-sm text-on-error-container">{submitError}</div>}

          <section className="grid gap-4">
            <M3TextField id="holiday-name" label="Event name" required value={name} onChange={event => setName(event.target.value)} placeholder="Event name" />
            <M3DateField id="holiday-date" label="Date" required value={date} onChange={setDate} />
            <M3TextField as="textarea" id="holiday-notes" label="Notes" value={notes} onChange={event => setNotes(event.target.value)} rows={3} placeholder="Gift ideas, plans..." />
          </section>

          <section className="grid gap-4">
            <h2 className="m3-type-title-medium text-on-surface">Notification preferences</h2>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Saving…' : 'Save Changes'}
          </M3Button>
        </form>
      </div>
    </AppShell>
  )
}
