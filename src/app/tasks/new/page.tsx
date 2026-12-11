'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { Suspense, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { TASK_ICONS } from '@/components/tasks/TasksTable'
import { M3IconChoiceGroup } from '@/components/ui/M3IconChoiceGroup'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { localTimeZone } from '@/lib/local-time'
import { isCompleteLocalDateTime } from '@/lib/date-time-local'
import { applyTemplateNotificationDefaults } from '@/lib/notification-preferences'

function NewTaskForm() {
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
  const [iconKey, setIconKey] = useState('trash')
  const [dueAt, setDueAt] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const dueAtFieldRef = useRef<HTMLFieldSetElement>(null)
  const [notes, setNotes] = useState(() => searchParams.get('notes') ?? '')
  const [frequency, setFrequency] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>(() => {
    const templateFrequency = searchParams.get('frequency')
    return templateFrequency === 'daily' || templateFrequency === 'weekly' || templateFrequency === 'monthly' || templateFrequency === 'yearly'
      ? templateFrequency
      : 'none'
  })
  const [ends, setEnds] = useState<'never' | 'after_occurrences' | 'on_date'>(() => {
    const templateEnds = searchParams.get('ends')
    return templateEnds === 'after_occurrences' || templateEnds === 'on_date' ? templateEnds : 'never'
  })
  const [endsValue, setEndsValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [dueAtFieldError, setDueAtFieldError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !isCompleteLocalDateTime(dueAt)) {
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
      await createReminder({
        name: name.trim(),
        category: 'task',
        icon_key: iconKey,
        notes: notes || undefined,
        timezone: localTimeZone(),
        task_details: { due_at: new Date(dueAt).toISOString() },
        recurrence_rules: {
          frequency,
          interval_count: 1,
          ends,
          ends_value: ends !== 'never' ? endsValue : undefined,
        },
        notification_preferences: prefsMatrixToPayload(prefsMatrix),
      })
      router.push('/tasks')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell title="Add Task">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/tasks" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to Tasks
        </Link>

        <h1 className="m3-page-title mb-8">Add a task</h1>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="m3-card grid gap-5 p-5">
            <div>
              <M3TextField id="task-name" label="Task name" inputRef={nameInputRef} required value={name} error={nameFieldError || undefined}
                onInvalid={() => setNameFieldError('Enter a task name.')}
                onChange={e => { setName(e.target.value); if (e.target.value.trim()) setNameFieldError('') }} placeholder="Task name" />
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
                value={endsValue}
                onChange={e => setEndsValue(e.target.value)}
                placeholder={ends === 'after_occurrences' ? 'Number of times' : ''}
              />
            )}

            <div>
              <M3TextField as="textarea" id="task-notes" label="Notes" value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Saving...' : 'Add Task'}
          </M3Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewTaskPage() {
  return (
    <Suspense fallback={<AppShell title="Add Task"><div className="m3-loading-state" role="status">Loading form…</div></AppShell>}>
      <NewTaskForm />
    </Suspense>
  )
}
