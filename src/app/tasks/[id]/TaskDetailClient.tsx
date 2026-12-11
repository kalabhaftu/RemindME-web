'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Trash2, CheckCircle2, Calendar, AlertTriangle } from '@/components/ui/MaterialIcons'
import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { Modal } from '@/components/ui/Modal'
import { TagPill } from '@/components/ui/TagPill'
import { ReminderItemWithDetails, deleteReminder } from '@/app/actions/reminders'
import { DynamicIcon } from '@/components/DynamicIcon'
import { M3MasterDetail } from '@/components/ui/M3MasterDetail'
import { M3Button, M3IconButton } from '@/components/ui/Button'

export function TaskDetailClient({ item, items }: { item: ReminderItemWithDetails; items: ReminderItemWithDetails[] }) {
  const router = useRouter()
  
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const handleDelete = async () => {
    if (isPending) return
    setIsPending(true)
    try {
      await deleteReminder(item.id)
      router.push('/tasks')
    } catch {
      setIsPending(false)
    }
  }

  const bgColor = item.color_accent || 'var(--m3-primary)'
  const rr = item.recurrence_rules
  const isOneOff = !rr || rr.frequency === 'yearly' && rr.ends === 'never' // We might need a better heuristic, but Task usually is one-off if rr is null or if there's no freq

  return (
    <AppShell title={item.name}>
      <M3MasterDetail category="task" items={items} selectedId={item.id}>
      <div className="m3-master-detail-main mx-auto grid w-full max-w-3xl gap-5">
        <Link href="/tasks" className="m3-master-detail-back inline-flex min-h-11 items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors">
          <ArrowLeft size={16} /> Back to Tasks
        </Link>

        <section className="m3-card grid gap-6 p-4 sm:p-6" aria-labelledby="task-detail-heading">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary-container text-on-primary-container">
                {item.icon_key ? (
                  <DynamicIcon name={item.icon_key} className="w-6 h-6" style={{ color: bgColor }} />
                ) : (
                  <CheckCircle2 size={24} style={{ color: bgColor }} />
                )}
              </div>
              <div>
                <h1 id="task-detail-heading" className="m3-page-title">{item.name}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Link href={`/tasks/${item.id}/edit`} className="m3-button m3-button-outlined">
                Edit
              </Link>
              <M3IconButton type="button" onClick={() => setIsDeleting(true)} className="text-error" aria-label={`Delete ${item.name}`} title="Delete">
                <Trash2 size={18} />
              </M3IconButton>
            </div>
          </header>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-detail-label">Type</div>
              <div className="mt-2 flex items-center gap-2 text-sm capitalize text-on-surface">
                <Calendar size={16} className="text-on-surface-variant" aria-hidden="true" />
                {isOneOff ? 'One-off Task' : `Repeating (${rr?.frequency})`}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-detail-label">Status</div>
              <div className="mt-2">
                <TagPill color="var(--m3-secondary-container)">Pending</TagPill>
              </div>
            </div>
          </div>

          {item.notes && (
            <div>
              <h2 className="m3-section-title mb-2">Notes</h2>
              <p className="m3-type-body-medium text-on-surface-variant">{item.notes}</p>
            </div>
          )}

          {item.notification_preferences && item.notification_preferences.length > 0 && (
            <div>
              <h2 className="m3-section-title mb-2">Notifications</h2>
              <div className="flex flex-wrap gap-2">
                {item.notification_preferences.filter(p => p.enabled).map(p => (
                  <TagPill key={p.channel} color="var(--m3-primary-container)">
                    {p.channel.replace('_', ' ')} · {p.lead_time.replace('_', ' ')}
                  </TagPill>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
      </M3MasterDetail>

      <Modal isOpen={isDeleting} onClose={() => setIsDeleting(false)} title="Confirm Delete" descriptionId="task-delete-description task-delete-warning">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-error-container text-on-error-container">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p id="task-delete-description" className="text-on-surface">Are you sure you want to delete <span className="font-semibold">{item.name}</span>?</p>
            <p id="task-delete-warning" className="mt-1 text-sm text-on-surface-variant">This action cannot be undone.</p>
          </div>
          <div className="flex gap-3 w-full mt-4">
            <M3Button
              type="button"
              onClick={() => setIsDeleting(false)}
              variant="outlined"
              className="flex-1"
            >
              Cancel
            </M3Button>
            <M3Button
              type="button"
              disabled={isPending}
              onClick={handleDelete}
              variant="danger"
              className="flex-1"
            >
              {isPending ? 'Deleting...' : 'Delete'}
            </M3Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  )
}
