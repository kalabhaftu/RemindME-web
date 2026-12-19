'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import Link from 'next/link'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { formatLocalDateTime } from '@/lib/local-time'
import { DEFAULT_TASK_ICON, TASK_ICONS, TASK_ICON_MAP } from '@/lib/task-icons'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Card, Button, IconButton, Search, Tooltip } from 'material/react'
import { symbolMarkup } from '@/components/dashboard-icons'

export function TasksTable({
  items,
  onMarkDone,
}: {
  items: ReminderItemWithDetails[]
  onMarkDone?: (id: string, date: string) => void
}) {
  const router = useRouter()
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
      <Card variant="filled" fullWidth>
        <section className="m3-empty-state" aria-labelledby="tasks-empty-title">
          <MaterialSymbol name="task_alt" size={32} />
          <h2 id="tasks-empty-title" className="m3-type-title-large-emphasized">No tasks yet</h2>
          <p>Create a reminder for something you want to get done.</p>
        </section>
      </Card>
    )
  }

  return (
    <section className="space-y-5" aria-label="Task reminders">
      <div className="max-w-xl">
        <Search
          id="tasks-search"
          ariaLabel="Search tasks"
          fullWidth
          noExpandOnFocus
          value={search}
          onInput={(event) => setSearch(event.detail.value)}
          placeholder="Search tasks"
        />
      </div>

      {rows.length === 0 ? (
        <Card variant="filled" fullWidth>
          <div className="m3-empty-state" role="status">
            <MaterialSymbol name="search" size={28} />
            <h2 className="m3-type-title-large-emphasized">No matching tasks</h2>
            <p>Try another task name.</p>
            <Button type="button" variant="tonal" onClick={() => setSearch('')}>Clear search</Button>
          </div>
        </Card>
      ) : (
        <>
          <p className="m3-type-body-medium text-on-surface-variant" aria-live="polite">
            {rows.length} {rows.length === 1 ? 'task' : 'tasks'}
          </p>
          <ul className="grid gap-3" aria-label="Tasks">
            {rows.map((item) => {
              const task = item.task_details
              const icon = item.icon_key ? TASK_ICON_MAP[item.icon_key] ?? DEFAULT_TASK_ICON : DEFAULT_TASK_ICON
              const dueLabel = task?.due_at ? formatLocalDateTime(task.due_at) : 'No due date'
              const frequency = item.recurrence_rules?.frequency
              const isRepeating = Boolean(frequency && frequency !== 'none')
              return (
                <li key={item.id}>
                  <Card variant="filled" fullWidth>
                    <div className="flex items-center gap-3 sm:gap-4">
                      <Link href={`/tasks/${item.id}`} className="m3-interactive-card flex min-w-0 flex-1 items-center gap-3 rounded-md no-underline sm:gap-4">
                        <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-primary-container text-on-primary-container">
                        <MaterialSymbol name={icon} size={24} weight={500} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="m3-type-title-medium-emphasized block truncate text-on-surface">{item.name}</span>
                          <span className="m3-type-body-medium mt-1 block text-on-surface-variant">{dueLabel}</span>
                          {isRepeating && <span className="m3-type-label-medium mt-1 block capitalize text-on-surface-variant">Repeats {frequency}</span>}
                        </span>
                      </Link>
                      <div className="flex shrink-0 items-center gap-1">
                        {onMarkDone && task?.due_at && (
                          <>
                            <IconButton
                              id={`mark-task-done-${item.id}`}
                              onClick={() => onMarkDone(item.id, format(parseISO(task.due_at!), 'yyyy-MM-dd'))}
                              ariaLabel={`Mark ${item.name} complete`}
                              icon={symbolMarkup('check_circle')}
                            />
                            <Tooltip for={`mark-task-done-${item.id}`} text="Mark done" />
                          </>
                        )}
                        <IconButton
                          id={`edit-task-${item.id}`}
                          onClick={() => router.push(`/tasks/${item.id}/edit`)}
                          ariaLabel={`Edit ${item.name}`}
                          icon={symbolMarkup('edit')}
                        />
                        <Tooltip for={`edit-task-${item.id}`} text="Edit" />
                      </div>
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

export { TASK_ICONS }
