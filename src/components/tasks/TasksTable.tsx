'use client'

import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import Link from 'next/link'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { formatLocalDateTime } from '@/lib/local-time'
import { DEFAULT_TASK_ICON, TASK_ICONS, TASK_ICON_MAP } from '@/lib/task-icons'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { M3List } from '@/components/ui/List'

export function TasksTable({
  items,
  onMarkDone,
}: {
  items: ReminderItemWithDetails[]
  onMarkDone?: (id: string, date: string) => void
}) {
  const [search, setSearch] = useState('')
  const tasks = useMemo(() => items.filter((item) => item.category === 'task'), [items])
  const rows = useMemo(() => {
    return tasks
      .filter((item) => !search.trim() || item.name.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => {
        const dateA = a.task_details?.due_at
        const dateB = b.task_details?.due_at
        if (!dateA || !dateB) return 0
        return new Date(dateA).getTime() - new Date(dateB).getTime()
      })
  }, [tasks, search])

  if (tasks.length === 0) {
    return (
      <section className="m3-card m3-empty-state" aria-labelledby="tasks-empty-title">
        <MaterialSymbol name="task_alt" size={32} />
        <h2 id="tasks-empty-title">No tasks yet</h2>
        <p>Create a reminder for something you want to get done.</p>
      </section>
    )
  }

  return (
    <section className="space-y-5" aria-label="Task reminders">
      <label className="m3-card grid max-w-xl gap-1.5 p-4 text-sm font-medium text-on-surface-variant">
        <span>Search tasks</span>
        <span className="relative block">
          <MaterialSymbol name="search" size={20} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Task name"
            className="m3-field w-full ps-10 pe-3"
          />
        </span>
      </label>

      {rows.length === 0 ? (
        <div className="m3-card m3-empty-state" role="status">
          <MaterialSymbol name="search" size={28} />
          <h2>No matching tasks</h2>
          <p>Try another task name.</p>
          <button type="button" className="m3-button m3-button-tonal" onClick={() => setSearch('')}>Clear search</button>
        </div>
      ) : (
        <>
          <p className="text-sm text-on-surface-variant" aria-live="polite">
            {rows.length} {rows.length === 1 ? 'task' : 'tasks'}
          </p>
          <M3List className="grid gap-3" aria-label="Tasks">
            {rows.map((item) => {
              const task = item.task_details
              const icon = item.icon_key ? TASK_ICON_MAP[item.icon_key] ?? DEFAULT_TASK_ICON : DEFAULT_TASK_ICON
              const dueLabel = task?.due_at ? formatLocalDateTime(task.due_at) : 'No due date'
              const frequency = item.recurrence_rules?.frequency
              const isRepeating = Boolean(frequency && frequency !== 'none')
              return (
                <li key={item.id} className="m3-card flex min-h-24 items-center gap-3 p-3 sm:gap-4 sm:p-4">
                  <Link href={`/tasks/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-md no-underline sm:gap-4">
                    <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-primary-container text-on-primary-container">
                    <MaterialSymbol name={icon} size={24} weight={500} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-on-surface">{item.name}</span>
                      <span className="mt-1 block text-sm text-on-surface-variant">{dueLabel}</span>
                      {isRepeating && <span className="mt-2 inline-flex rounded-full bg-secondary-container px-2.5 py-1 text-xs font-medium capitalize text-on-secondary-container">Repeats {frequency}</span>}
                    </span>
                  </Link>
                  {onMarkDone && task?.due_at && (
                    <button
                      type="button"
                      onClick={() => onMarkDone(item.id, format(parseISO(task.due_at!), 'yyyy-MM-dd'))}
                      className="m3-icon-button border border-outline-variant"
                      aria-label={`Mark ${item.name} complete`}
                      title="Mark done"
                    >
                      <MaterialSymbol name="radio_button_unchecked" size={24} />
                    </button>
                  )}
                </li>
              )
            })}
          </M3List>
        </>
      )}
    </section>
  )
}

export { TASK_ICONS }
