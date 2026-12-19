'use client'

import Link from 'next/link'
import { Button, ButtonGroup, ButtonGroupItem, Card, Datepicker, LoadingIndicator, Select, SelectOption, TextField } from 'material/react'
import type { TextFieldElement } from 'material/elements'
import { Suspense, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { TASK_ICONS } from '@/components/tasks/TasksTable'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'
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
  const nameInputRef = useRef<TextFieldElement>(null)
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
        <Link href="/tasks" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to Tasks
        </Link>

        <h1 className="m3-page-title mb-8">Add a task</h1>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <Card variant="outlined" fullWidth>
            <section className="grid gap-5">
              <div>
                <TextField className="w-full" variant="outlined" id="task-name" label="Task name" ref={nameInputRef} required value={name} error={Boolean(nameFieldError)} supportingText={nameFieldError || undefined}
                  onInvalid={() => setNameFieldError('Enter a task name.')}
                  onInput={e => { setName(e.detail.value); if (e.detail.value.trim()) setNameFieldError('') }} placeholder="Task name" />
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
                  value={endsValue}
                  onInput={e => setEndsValue(e.detail.value)}
                  placeholder="Number of times"
                />
              )}

              <div>
                <TextField className="w-full" variant="outlined" type="multiline" id="task-notes" label="Notes" value={notes} onInput={e => setNotes(e.detail.value)} />
              </div>
            </section>
          </Card>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button type="submit" variant="filled" loading={loading} disabled={loading}>
            {loading ? 'Saving…' : 'Add Task'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewTaskPage() {
  return (
    <Suspense fallback={<AppShell title="Add Task"><div className="m3-loading-state" role="status"><LoadingIndicator ariaLabel="Loading task form" /><span>Loading form…</span></div></AppShell>}>
      <NewTaskForm />
    </Suspense>
  )
}
