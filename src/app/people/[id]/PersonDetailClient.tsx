'use client'

import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { ReminderItemWithDetails, deleteReminder } from '@/app/actions/reminders'
import { getAge, getDaysUntilBirthday, getZodiacSign } from '@/utils/computed'
import { GENDER_LABELS, RELATIONSHIP_LABELS, ZODIAC_META } from '@/lib/constants'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'
import { M3MasterDetail } from '@/components/ui/M3MasterDetail'
import Link from 'next/link'
import { Button, Card, Dialog, IconButton, Tooltip } from 'material/react'

export function PersonDetailClient({ item, items }: { item: ReminderItemWithDetails; items: ReminderItemWithDetails[] }) {
  const router = useRouter()
  const p = item.person_details
  const birthdate = p?.birthdate

  const [isDeleting, setIsDeleting] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const handleDelete = async () => {
    if (isPending) return
    setIsPending(true)
    try {
      await deleteReminder(item.id)
      router.push('/people')
    } catch {
      setIsPending(false)
    }
  }

  const age = birthdate ? getAge(birthdate) : null
  const days = birthdate ? getDaysUntilBirthday(birthdate) : null
  const zodiac = birthdate ? getZodiacSign(birthdate) : null
  const defaultGender = { label: '—' }
  const gender = (p?.gender && GENDER_LABELS[p.gender]) ? GENDER_LABELS[p.gender] : defaultGender
  const rel = RELATIONSHIP_LABELS[p?.relationship ?? 'other']
  const zodiacMeta = zodiac ? ZODIAC_META[zodiac] : null

  return (
    <AppShell title={item.name}>
      <M3MasterDetail category="person" items={items} selectedId={item.id}>
      <div className="m3-master-detail-main mx-auto grid w-full max-w-3xl gap-5">
        <Link href="/people" className="m3-master-detail-back inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to People
        </Link>

        <Card variant="filled" className="grid gap-6 p-4 sm:p-6" aria-labelledby="person-detail-heading">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary-container text-on-primary-container">
                <MaterialSymbol name="person" size={24} ariaHidden />
              </div>
              <div>
                <h1 id="person-detail-heading" className="m3-page-title">{item.name}</h1>
                {birthdate && (
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {format(parseISO(birthdate), 'MMMM d, yyyy')}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Link href={`/people/${item.id}/edit`} className="underline">
                Edit
              </Link>
              <IconButton id={`delete-person-${item.id}`} type="button" onClick={() => setIsDeleting(true)} className="text-error" ariaLabel={`Delete ${item.name}`} icon={symbolMarkup('delete', 18)} />
              <Tooltip for={`delete-person-${item.id}`} text="Delete" />
            </div>
          </header>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {age !== null && (
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-detail-label">Age</div>
                <div className="m3-type-headline-small-emphasized mt-1 text-on-surface">{age}</div>
              </div>
            )}
            {days !== null && (
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-detail-label">Days to birthday</div>
                <div className="m3-type-headline-small-emphasized mt-1 text-primary">{days}</div>
              </div>
            )}
            {zodiac && zodiacMeta && (
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-detail-label">Zodiac</div>
                <p className="m3-type-body-medium-emphasized mt-2 text-primary"><span aria-hidden="true">{zodiacMeta.glyph}</span> {zodiac}</p>
              </div>
            )}
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-detail-label">Relationship</div>
              <div className="mt-2 flex items-center gap-2 text-sm text-on-surface">
                <MaterialSymbol name={rel.icon} size={18} ariaHidden="true" />
                {rel.label}
              </div>
            </div>
          </div>

          {gender.label !== '—' && (
            <div>
              <p className="m3-type-body-medium text-on-surface-variant">{gender.label}</p>
            </div>
          )}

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
