'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, useDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { TASK_ICONS } from '@/components/tasks/TasksTable'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { cn } from '@/lib/cn'
import { localTimeZone } from '@/lib/local-time'

export default function NewTaskPage() {
  const router = useRouter()
  const defaultPrefs = useDefaultPrefs()
  const [prefsMatrix, setPrefsMatrix] = useState(defaultPrefs)
  useEffect(() => { setPrefsMatrix(defaultPrefs) }, [defaultPrefs])

  const [name, setName] = useState('')
  const [iconKey, setIconKey] = useState('trash')
  const [dueAt, setDueAt] = useState('')
  const [notes, setNotes] = useState('')
  const [frequency, setFrequency] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none')
  const [ends, setEnds] = useState<'never' | 'after_occurrences' | 'on_date'>('never')
  const [endsValue, setEndsValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const nameParam = params.get('name')
    const notesParam = params.get('notes')
    if (nameParam) setName(nameParam)
    if (notesParam) setNotes(notesParam)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !dueAt) {
      setError('Name and due date are required.')
      return
    }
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
      router.refresh()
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="m3-card grid gap-5 p-5">
            <div>
              <label htmlFor="task-name" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Task name *</label>
              <input id="task-name" type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="Task name"
                className="m3-field w-full rounded-lg px-4 py-3" />
            </div>

            <div>
              <span id="task-icon-label" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-3">Icon</span>
              <div role="group" aria-labelledby="task-icon-label" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {TASK_ICONS.map(({ key, label, icon }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={iconKey === key}
                    onClick={() => setIconKey(key)}
                    className={cn(
                      'flex flex-col items-center gap-1 p-3 rounded-lg border transition-colors',
                      iconKey === key
                        ? 'border-primary bg-primary-container'
                        : 'border-outline-variant hover:bg-surface-container-high'
                    )}
                  >
                    <MaterialSymbol name={icon} size={24} className="text-primary" />
                    <span className="text-xs text-on-surface-variant">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="task-due-at" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Due date & time *</label>
              <input id="task-due-at" type="datetime-local" required value={dueAt} onChange={e => setDueAt(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3 text-on-surface" />
              <p className="mt-2 text-xs text-on-surface-variant">Uses your device time zone: {localTimeZone()}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="task-frequency" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Repeat</label>
                <select id="task-frequency" value={frequency} onChange={e => setFrequency(e.target.value as typeof frequency)}
                  className="m3-field w-full rounded-lg px-4 py-3 text-sm">
                  <option value="none">Once</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              {frequency !== 'none' && (
                <div>
                  <label htmlFor="task-ends" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Ends</label>
                  <select id="task-ends" value={ends} onChange={e => setEnds(e.target.value as typeof ends)}
                    className="m3-field w-full rounded-lg px-4 py-3 text-sm">
                    <option value="never">Forever</option>
                    <option value="after_occurrences">After N times</option>
                    <option value="on_date">On date</option>
                  </select>
                </div>
              )}
            </div>

            {frequency !== 'none' && ends !== 'never' && (
              <input
                aria-label={ends === 'on_date' ? 'Repeat end date' : 'Number of repetitions'}
                type={ends === 'on_date' ? 'date' : 'number'}
                value={endsValue}
                onChange={e => setEndsValue(e.target.value)}
                placeholder={ends === 'after_occurrences' ? 'Number of times' : ''}
                className="m3-field w-full rounded-lg px-4 py-3 text-sm"
              />
            )}

            <div>
              <label htmlFor="task-notes" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Notes</label>
              <textarea id="task-notes" value={notes} onChange={e => setNotes(e.target.value)} rows={2}
                className="m3-field w-full resize-none rounded-lg px-4 py-3" />
            </div>
          </section>

          <section className="m3-card grid gap-5 p-5">
            <h3 className="text-sm uppercase tracking-wide font-medium text-on-surface-variant">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <button type="submit" disabled={loading}
            className="m3-button w-full disabled:opacity-50">
            {loading ? 'Saving...' : 'Add Task'}
          </button>
        </form>
      </div>
    </AppShell>
  )
}
