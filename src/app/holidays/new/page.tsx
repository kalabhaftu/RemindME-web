'use client'

import Link from 'next/link'
import { Button, Card, Datepicker, LoadingIndicator, TextField } from 'material/react'
import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { applyTemplateNotificationDefaults } from '@/lib/notification-preferences'

function NewCustomHolidayForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultPrefs = useDefaultPrefs()
  const templateChannels = searchParams.get('channels')
  const templateLeadTime = searchParams.get('lead_time')
  const templatePrefs = useMemo(() => applyTemplateNotificationDefaults(
    defaultPrefs,
    templateChannels === null ? null : templateChannels.split(',').filter(Boolean),
    templateLeadTime,
  ), [defaultPrefs, templateChannels, templateLeadTime])
  const [prefsMatrix, setPrefsMatrix] = useEditableDefaultPrefs(templatePrefs)

  const [name, setName] = useState(() => searchParams.get('name') ?? '')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState(() => searchParams.get('notes') ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [dateFieldError, setDateFieldError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !date) {
      setNameFieldError(name.trim() ? '' : 'Enter an event name.')
      setDateFieldError(date ? '' : 'Choose a date.')
      setError('Name and date are required.')
      return
    }
    setNameFieldError('')
    setDateFieldError('')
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create holiday')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell title="Add Custom Event">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/holidays" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to Holidays
        </Link>

        <h1 className="m3-page-title mb-6">Add a custom event</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>
          )}

          <Card variant="outlined" fullWidth>
            <section className="grid gap-5">
              <div>
                <TextField className="w-full" variant="outlined" id="holiday-name" label="Event name" required value={name} error={Boolean(nameFieldError)} supportingText={nameFieldError || undefined}
                  onInvalid={() => setNameFieldError('Enter an event name.')}
                  onInput={e => { setName(e.detail.value); if (e.detail.value.trim()) setNameFieldError('') }} placeholder="Event name" />
              </div>

              <div>
                <Datepicker
                  className="w-full"
                  variant="docked"
                  id="holiday-date"
                  label="Date"
                  required
                  supportingText={dateFieldError || undefined}
                  value={date}
                  onChange={event => {
                    const value = event.detail.value
                    setDate(value)
                    if (value) setDateFieldError('')
                  }}
                />
              </div>

              <div>
                <TextField className="w-full" variant="outlined" type="multiline" id="holiday-notes" label="Notes" value={notes} onInput={e => setNotes(e.detail.value)} placeholder="Gift ideas, plans..." />
              </div>
            </section>
          </Card>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button
            type="submit"
            variant="filled"
            loading={loading}
            disabled={loading}
          >
            {loading ? 'Saving…' : 'Add Event'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewCustomHolidayPage() {
  return (
    <Suspense fallback={<AppShell title="Add Custom Event"><div className="m3-loading-state" role="status"><LoadingIndicator ariaLabel="Loading event form" /><span>Loading form…</span></div></AppShell>}>
      <NewCustomHolidayForm />
    </Suspense>
  )
}
