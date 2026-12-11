'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { ArrowLeft, Trash2, AlertTriangle } from '@/components/ui/MaterialIcons'
import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { Modal } from '@/components/ui/Modal'
import { TagPill } from '@/components/ui/TagPill'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { ReminderItemWithDetails, deleteReminder } from '@/app/actions/reminders'
import { M3MasterDetail } from '@/components/ui/M3MasterDetail'
import { M3Button, M3IconButton } from '@/components/ui/Button'

export function SubscriptionDetailClient({ item, items }: { item: ReminderItemWithDetails; items: ReminderItemWithDetails[] }) {
  const router = useRouter()
  const s = item.subscription_details
  const renewalDate = s?.renewal_date
  
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const handleDelete = async () => {
    if (isPending) return
    setIsPending(true)
    try {
      await deleteReminder(item.id)
      router.push('/subscriptions')
    } catch {
      setIsPending(false)
    }
  }

  return (
    <AppShell title={item.name}>
      <M3MasterDetail category="subscription" items={items} selectedId={item.id}>
      <div className="m3-master-detail-main mx-auto grid w-full max-w-3xl gap-5">
        <Link href="/subscriptions" className="m3-master-detail-back inline-flex min-h-11 items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors">
          <ArrowLeft size={16} /> Back to Subscriptions
        </Link>

        <section className="m3-card grid gap-6 p-4 sm:p-6" aria-labelledby="subscription-detail-heading">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-center gap-4">
              <ResilientBrandImage name={item.name} src={s?.logo_url} brandDomain={s?.logo_domain} size="md" />
              <div>
                <h1 id="subscription-detail-heading" className="m3-page-title">{item.name}</h1>
                {renewalDate && (
                  <p className="mt-1 text-sm text-on-surface-variant">
                    Next renewal: {format(parseISO(renewalDate), 'MMMM d, yyyy')}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Link href={`/subscriptions/${item.id}/edit`} className="m3-button m3-button-outlined">
                Edit
              </Link>
              <M3IconButton type="button" onClick={() => setIsDeleting(true)} className="text-error" aria-label={`Delete ${item.name}`} title="Delete">
                <Trash2 size={18} />
              </M3IconButton>
            </div>
          </header>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-detail-label">Billing amount</div>
              <div className="m3-type-title-large-emphasized mt-1 text-on-surface">
                {s?.billing_amount != null ? `${s.billing_amount} ${s.billing_currency}` : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-detail-label">Cycle</div>
              <div className="mt-2 text-sm capitalize text-on-surface">{s?.cycle ?? '—'}</div>
            </div>
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-detail-label">Status</div>
              <div className="mt-2">
                <TagPill color="var(--m3-secondary-container)">Active</TagPill>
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

      <Modal isOpen={isDeleting} onClose={() => setIsDeleting(false)} title="Confirm Delete" descriptionId="subscription-delete-description subscription-delete-warning">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-error-container text-on-error-container">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p id="subscription-delete-description" className="text-on-surface">Are you sure you want to delete <span className="font-semibold">{item.name}</span>?</p>
            <p id="subscription-delete-warning" className="mt-1 text-sm text-on-surface-variant">This action cannot be undone.</p>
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
