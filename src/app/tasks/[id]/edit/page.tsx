'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { prefsFromItem } from '@/lib/prefs-utils'
import { TASK_ICONS } from '@/components/tasks/TasksTable'
import { M3IconChoiceGroup } from '@/components/ui/M3IconChoiceGroup'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { localTimeZone } from '@/lib/local-time'
import { isCompleteLocalDateTime } from '@/lib/date-time-local'

export default function EditTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
  const [name, setName] = useState('')
  const [iconKey, setIconKey] = useState('trash')
  const [dueAt, setDueAt] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const dueAtFieldRef = useRef<HTMLFieldSetElement>(null)
  const [notes, setNotes] = useState('')
  const [frequency, setFrequency] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none')
  const [ends, setEnds] = useState<'never' | 'after_occurrences' | 'on_date'>('never')
  const [endsValue, setEndsValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [dueAtFieldError, setDueAtFieldError] = useState('')

  useEffect(() => {
    params.then(({ id }) => {
      getReminder(id).then(data => {
        if (!data || data.category !== 'task') {
          router.push('/tasks')
          return
        }
        setItem(data)
        setName(data.name)
        setNotes(data.notes ?? '')
        setIconKey(data.icon_key ?? 'trash')
        const t = data.task_details
        if (t) {
          setDueAt(t.due_at ? (t.due_at.length === 10 ? `${t.due_at}T00:00` : t.due_at.slice(0, 16)) : '')
        }
        const rr = data.recurrence_rules
        if (rr) {
          setFrequency(rr.frequency as typeof frequency)
          setEnds(rr.ends)
          setEndsValue(rr.ends_value ?? '')
        }
        setPrefsMatrix(prefsFromItem(data))
      })
    })
  }, [params, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!item || !name.trim() || !isCompleteLocalDateTime(dueAt)) {
      setNameFieldError(name.trim() ? '' : 'Enter a task name.')
      setDueAtFieldError(isCompleteLocalDateTime(dueAt) ? '' : 'Choose a due date and time.')
      setError('Name, due date, and time are required.')
      if (!name.trim()) nameInputRef.current?.focus()
      else if (!isCompleteLocalDateTime(dueAt)) dueAtFieldRef.current?.focus()
      return
    }
    setNameFieldError('')
    setDueAtFieldError('')
    setLoading(true)
    setError('')
    try {
      await updateReminder(item.id, {
        name: name.trim(),
        icon_key: iconKey,
        notes,
        timezone: localTimeZone(),
        task_details: { due_at: new Date(dueAt).toISOString() },
        recurrence_rules: {
          frequency,
          interval_count: 1,
          ends: frequency === 'none' ? 'never' : ends,
          ends_value: frequency !== 'none' && ends !== 'never' ? endsValue : undefined,
        },
        notification_preferences: prefsMatrix ? prefsMatrixToPayload(prefsMatrix) : [],
      })
      router.push('/tasks')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update')
    } finally {
      setLoading(false)
    }
  }

  if (!item || !prefsMatrix) {
    return (
      <AppShell title="Edit Task">
        <div className="flex justify-center py-20">
          <div role="status" aria-label="Loading task" className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Task">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/tasks" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back
        </Link>

        <h1 className="m3-page-title mb-8">Edit {item.name}</h1>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="grid gap-4">
            <div>
              <M3TextField id="task-name" label="Task name" inputRef={nameInputRef} required value={name} error={nameFieldError || undefined}
                onChange={e => { setName(e.target.value); if (e.target.value.trim()) setNameFieldError('') }} />
            </div>

            <div>
              <M3IconChoiceGroup
                legend="Icon"
                name="task-icon"
                value={iconKey}
                options={TASK_ICONS.map(({ key, label, icon }) => ({ value: key, label, icon }))}
                onChange={setIconKey}
              />
            </div>

            <div>
              <M3DateTimeField id="task-due-at" label="Due date and time" focusRef={dueAtFieldRef} required value={dueAt} error={dueAtFieldError || undefined}
                onChange={value => { setDueAt(value); if (isCompleteLocalDateTime(value)) setDueAtFieldError('') }} />
              <p className="m3-type-body-small mt-2 text-on-surface-variant">Uses your device time zone: {localTimeZone()}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="task-frequency" className="m3-type-label-large mb-2 block text-on-surface-variant">Repeat</label>
                <M3SelectField id="task-frequency" value={frequency} onChange={e => setFrequency(e.target.value as typeof frequency)}>
                  <option value="none">Once</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </M3SelectField>
              </div>
              {frequency !== 'none' && (
                <div>
                  <label htmlFor="task-ends" className="m3-type-label-large mb-2 block text-on-surface-variant">Ends</label>
                  <M3SelectField id="task-ends" value={ends} onChange={e => setEnds(e.target.value as typeof ends)}>
                    <option value="never">Forever</option>
                    <option value="after_occurrences">After N times</option>
                    <option value="on_date">On date</option>
                  </M3SelectField>
                </div>
              )}
            </div>

            {frequency !== 'none' && ends !== 'never' && (
              <M3TextField
                id="task-repeat-end"
                label={ends === 'on_date' ? 'Repeat end date' : 'Number of repetitions'}
                type={ends === 'on_date' ? 'date' : 'number'}
                min={ends === 'after_occurrences' ? 1 : undefined}
                required
                value={endsValue}
                onChange={e => setEndsValue(e.target.value)}
                placeholder={ends === 'after_occurrences' ? 'Number of times' : undefined}
              />
            )}

            <div>
              <M3TextField as="textarea" id="task-notes" label="Notes" value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium-emphasized text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button type="submit" disabled={loading}
            className="m3-button w-full">
            {loading ? 'Saving...' : 'Save Changes'}
          </M3Button>
        </form>
      </div>
    </AppShell>
  )
}
