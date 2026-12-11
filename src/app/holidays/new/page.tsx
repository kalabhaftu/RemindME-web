'use client'

import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { M3DateField } from '@/components/ui/M3DateField'
import { M3TextField } from '@/components/ui/M3TextField'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { applyTemplateNotificationDefaults } from '@/lib/notification-preferences'
import { M3Button } from '@/components/ui/Button'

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
              <M3TextField id="holiday-name" label="Event name" required value={name} error={nameFieldError || undefined}
                onInvalid={() => setNameFieldError('Enter an event name.')}
                onChange={e => { setName(e.target.value); if (e.target.value.trim()) setNameFieldError('') }} placeholder="Event name" />
            </div>

            <div>
              <M3DateField
                id="holiday-date"
                label="Date"
                required
                error={dateFieldError || undefined}
                value={date}
                onChange={value => { setDate(value); if (value) setDateFieldError('') }}
              />
            </div>

            <div>
              <M3TextField as="textarea" id="holiday-notes" label="Notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Gift ideas, plans..." />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Saving...' : 'Add Event'}
          </M3Button>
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
