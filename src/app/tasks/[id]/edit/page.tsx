'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { prefsFromItem } from '@/lib/prefs-utils'
import { TASK_ICONS } from '@/components/tasks/TasksTable'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { cn } from '@/lib/cn'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { format, parseISO } from 'date-fns'
import { localTimeZone } from '@/lib/local-time'

function toDatetimeLocal(iso: string): string {
  const d = parseISO(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function EditTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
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
    if (!item || !name.trim() || !dueAt) {
      setError('Name and due date are required.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await updateReminder(item.id, {
        name: name.trim(),
        icon_key: iconKey,
        notes: notes || undefined,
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
      router.refresh()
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="m3-card grid gap-5 p-5">
            <div>
              <label htmlFor="task-name" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Task name *</label>
              <input id="task-name" type="text" required value={name} onChange={e => setName(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3" />
            </div>

            <div>
              <span id="task-icon-label" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-3">Icon</span>
              <div role="group" aria-labelledby="task-icon-label" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {TASK_ICONS.map(({ key, label, icon }) => (
                  <button key={key} type="button" aria-pressed={iconKey === key} onClick={() => setIconKey(key)}
                    className={cn(
                      'flex flex-col items-center gap-1 p-3 rounded-lg border transition-colors',
                      iconKey === key ? 'border-primary bg-primary-container' : 'border-outline-variant hover:bg-surface-container-high'
                    )}>
                    <MaterialSymbol name={icon} size={24} className="text-primary" />
                    <span className="text-xs text-on-surface-variant">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="task-due-at" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Due date & time *</label>
              <input id="task-due-at" type="datetime-local" required value={dueAt} onChange={e => setDueAt(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3" />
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
                min={ends === 'after_occurrences' ? 1 : undefined}
                required
                value={endsValue}
                onChange={e => setEndsValue(e.target.value)}
                placeholder={ends === 'after_occurrences' ? 'Number of times' : undefined}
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
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </AppShell>
  )
}
