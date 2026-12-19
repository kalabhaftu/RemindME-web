'use client'

import { Button, Card, Dialog, IconButton, Tooltip } from 'material/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { ReminderItemWithDetails, deleteReminder } from '@/app/actions/reminders'
import { DynamicIcon } from '@/components/DynamicIcon'
import { M3MasterDetail } from '@/components/ui/M3MasterDetail'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'
import Link from 'next/link'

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
  const isOneOff = !rr || rr.frequency === 'none'

  return (
    <AppShell title={item.name}>
      <M3MasterDetail category="task" items={items} selectedId={item.id}>
      <div className="m3-master-detail-main mx-auto grid w-full max-w-3xl gap-5">
        <Link href="/tasks" className="m3-master-detail-back inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to Tasks
        </Link>

        <Card variant="outlined" fullWidth>
          <section className="grid gap-6" aria-labelledby="task-detail-heading">
            <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex items-center gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary-container text-on-primary-container">
                  {item.icon_key ? (
                    <DynamicIcon name={item.icon_key} className="w-6 h-6" style={{ color: bgColor }} />
                  ) : (
                    <MaterialSymbol name="check_circle" size={24} style={{ color: bgColor }} ariaHidden />
                  )}
                </div>
                <div>
                  <h1 id="task-detail-heading" className="m3-page-title">{item.name}</h1>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <Link href={`/tasks/${item.id}/edit`} className="underline">
                  Edit
                </Link>
                <IconButton id={`delete-task-${item.id}`} type="button" onClick={() => setIsDeleting(true)} className="text-error" ariaLabel={`Delete ${item.name}`} icon={symbolMarkup('delete', 18)} />
                <Tooltip for={`delete-task-${item.id}`} text="Delete" />
              </div>
            </header>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-detail-label">Type</div>
                <div className="mt-2 flex items-center gap-2 text-sm capitalize text-on-surface">
                  <MaterialSymbol name="calendar_today" size={16} className="text-on-surface-variant" ariaHidden />
                  {isOneOff ? 'One-off Task' : `Repeating (${rr?.frequency})`}
                </div>
              </div>
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-detail-label">Status</div>
                <div className="mt-2">
                  <span className="m3-type-body-medium-emphasized text-secondary">Pending</span>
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
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {item.notification_preferences.filter(p => p.enabled).map(p => (
                    <span key={p.channel} className="m3-type-body-medium text-primary">
                      {p.channel.replace('_', ' ')} · {p.lead_time.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </Card>
      </div>
      </M3MasterDetail>

      <Dialog
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        headline="Confirm Delete"
        size="medium"
        closeButton
        actions={(
          <>
            <Button type="button" onClick={() => setIsDeleting(false)} variant="outlined">Cancel</Button>
            <Button type="button" disabled={isPending} onClick={handleDelete} variant="filled" className="bg-error text-on-error">
              {isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </>
        )}
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-error-container text-on-error-container">
            <MaterialSymbol name="warning" size={24} ariaHidden />
          </div>
          <div>
            <p className="text-on-surface">Are you sure you want to delete <span className="m3-type-body-medium-emphasized">{item.name}</span>?</p>
            <p className="mt-1 text-sm text-on-surface-variant">This action cannot be undone.</p>
          </div>
        </div>
      </Dialog>
    </AppShell>
  )
}
