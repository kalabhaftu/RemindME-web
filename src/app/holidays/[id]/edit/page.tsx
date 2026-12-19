'use client'

import Link from 'next/link'
import { Button, Card, Datepicker, LoadingIndicator, TextField } from 'material/react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getReminder, ReminderItemWithDetails, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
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
          <Link href="/holidays" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
            <MaterialSymbol name="arrow_back" size={20} ariaHidden />
            Back to Holidays
          </Link>
          {pageError ? (
            <Card variant="outlined" fullWidth>
              <section className="grid gap-4" role="alert">
                <p className="text-on-error-container">{pageError}</p>
                <Button variant="outlined" onClick={() => router.push('/holidays')}>Return to Holidays</Button>
              </section>
            </Card>
          ) : (
            <div className="m3-loading-state" role="status"><LoadingIndicator ariaLabel="Loading custom event" /><span>Loading custom event…</span></div>
          )}
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Custom Event">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/holidays" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to Holidays
        </Link>

        <h1 className="m3-page-title mb-6">Edit custom event</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {submitError && <div role="alert" className="rounded-lg border border-error bg-error-container p-3 text-sm text-on-error-container">{submitError}</div>}

          <section className="grid gap-4">
            <TextField className="w-full" variant="outlined" id="holiday-name" label="Event name" required value={name} onInput={event => setName(event.detail.value)} placeholder="Event name" />
            <Datepicker className="w-full" variant="docked" id="holiday-date" label="Date" required value={date} onChange={event => setDate(event.detail.value)} />
            <TextField className="w-full" variant="outlined" type="multiline" id="holiday-notes" label="Notes" value={notes} onInput={event => setNotes(event.detail.value)} placeholder="Gift ideas, plans..." />
          </section>

          <section className="grid gap-4">
            <h2 className="m3-type-title-medium text-on-surface">Notification preferences</h2>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button type="submit" variant="filled" loading={loading} disabled={loading}>
            {loading ? 'Saving…' : 'Save Changes'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}
