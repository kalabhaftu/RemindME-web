'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { prefsFromItem } from '@/lib/prefs-utils'
import { TASK_ICONS } from '@/components/tasks/TasksTable'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'
import { Button, ButtonGroup, ButtonGroupItem, Datepicker, LoadingIndicator, Select, SelectOption, TextField } from 'material/react'
import type { TextFieldElement } from 'material/elements'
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
  const nameInputRef = useRef<TextFieldElement>(null)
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
        <div className="flex justify-center py-20" role="status" aria-live="polite">
          <span className="sr-only">Loading task details</span>
          <LoadingIndicator size={32} ariaLabel="Loading task details" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Task">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/tasks" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back
        </Link>

        <h1 className="m3-page-title mb-8">Edit {item.name}</h1>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="grid gap-4">
            <div>
              <TextField className="w-full" variant="outlined" id="task-name" label="Task name" ref={nameInputRef} required value={name} error={Boolean(nameFieldError)} supportingText={nameFieldError || undefined}
                onInput={e => { setName(e.detail.value); if (e.detail.value.trim()) setNameFieldError('') }} />
            </div>

            <fieldset className="grid gap-3">
              <legend className="m3-type-title-small text-on-surface">Icon</legend>
              <ButtonGroup
                selection="single"
                required
                value={iconKey}
                aria-label="Icon"
                className="w-full"
                onChange={(event) => {
                  if (typeof event.detail.value === 'string') setIconKey(event.detail.value)
                }}
              >
                {TASK_ICONS.map(({ key, label, icon }) => (
                  <ButtonGroupItem
                    key={key}
                    value={key}
                    label={label}
                    icon={symbolMarkup(icon)}
                  />
                ))}
              </ButtonGroup>
            </fieldset>

            <div>
              <M3DateTimeField id="task-due-at" label="Due date and time" focusRef={dueAtFieldRef} required value={dueAt} error={dueAtFieldError || undefined}
                onChange={value => { setDueAt(value); if (isCompleteLocalDateTime(value)) setDueAtFieldError('') }} />
              <p className="m3-type-body-small mt-2 text-on-surface-variant">Uses your device time zone: {localTimeZone()}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Select
                  id="task-frequency"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Repeat"
                  value={frequency}
                  onChange={event => setFrequency((event.detail.value ?? 'none') as typeof frequency)}
                >
                  <SelectOption value="none">Once</SelectOption>
                  <SelectOption value="daily">Daily</SelectOption>
                  <SelectOption value="weekly">Weekly</SelectOption>
                  <SelectOption value="monthly">Monthly</SelectOption>
                  <SelectOption value="yearly">Yearly</SelectOption>
                </Select>
              </div>
              {frequency !== 'none' && (
                <div>
                  <Select
                    id="task-ends"
                    className="w-full"
                    variant="outlined"
                    popupSurface="expressive"
                    label="Ends"
                    value={ends}
                    onChange={event => setEnds((event.detail.value ?? 'never') as typeof ends)}
                  >
                    <SelectOption value="never">Forever</SelectOption>
                    <SelectOption value="after_occurrences">After N times</SelectOption>
                    <SelectOption value="on_date">On date</SelectOption>
                  </Select>
                </div>
              )}
            </div>

            {frequency !== 'none' && ends === 'on_date' && (
              <Datepicker
                className="w-full"
                variant="docked"
                id="task-repeat-end"
                label="Repeat end date"
                required
                value={endsValue}
                onChange={event => setEndsValue(event.detail.value)}
              />
            )}
            {frequency !== 'none' && ends === 'after_occurrences' && (
              <TextField
                className="w-full"
                variant="outlined"
                id="task-repeat-end"
                label="Number of repetitions"
                type="number"
                required
                value={endsValue}
                onInput={e => setEndsValue(e.detail.value)}
                placeholder="Number of times"
              />
            )}

            <div>
              <TextField className="w-full" variant="outlined" type="multiline" id="task-notes" label="Notes" value={notes} onInput={e => setNotes(e.detail.value)} />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium-emphasized text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button type="submit" loading={loading} disabled={loading} variant="filled">
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}
