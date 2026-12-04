'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { ArrowLeft, Trash2, User, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { Modal } from '@/components/ui/Modal'
import { TagPill } from '@/components/ui/TagPill'
import { ReminderItemWithDetails, deleteReminder } from '@/app/actions/reminders'
import { getAge, getDaysUntilBirthday, getZodiacSign } from '@/utils/computed'
import { GENDER_LABELS, RELATIONSHIP_LABELS, ZODIAC_META } from '@/lib/constants'

export function PersonDetailClient({ item }: { item: ReminderItemWithDetails }) {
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
      router.refresh()
    } catch {
      setIsPending(false)
    }
  }

  const age = birthdate ? getAge(birthdate) : null
  const days = birthdate ? getDaysUntilBirthday(birthdate) : null
  const zodiac = birthdate ? getZodiacSign(birthdate) : null
  const defaultGender = { label: '—', color: 'var(--m3-surface-container-high)' }
  const gender = (p?.gender && GENDER_LABELS[p.gender]) ? GENDER_LABELS[p.gender] : defaultGender
  const rel = RELATIONSHIP_LABELS[p?.relationship ?? 'other']
  const zodiacMeta = zodiac ? ZODIAC_META[zodiac] : null

  return (
    <AppShell title={item.name}>
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <Link href="/people" className="inline-flex min-h-11 items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors">
          <ArrowLeft size={16} /> Back to People
        </Link>

        <section className="m3-card grid gap-6 p-4 sm:p-6" aria-labelledby="person-detail-heading">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary-container text-on-primary-container">
                <User size={24} aria-hidden="true" />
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
              <Link href={`/people/${item.id}/edit`} className="m3-button m3-button-outlined">
                Edit
              </Link>
              <button type="button" onClick={() => setIsDeleting(true)} className="m3-icon-button text-error" aria-label={`Delete ${item.name}`} title="Delete">
                <Trash2 size={18} />
              </button>
            </div>
          </header>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {age !== null && (
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-overline">Age</div>
                <div className="mt-1 text-2xl font-semibold text-on-surface">{age}</div>
              </div>
            )}
            {days !== null && (
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-overline">Days to birthday</div>
                <div className="mt-1 text-2xl font-semibold text-primary">{days}</div>
              </div>
            )}
            {zodiac && zodiacMeta && (
              <div className="rounded-2xl bg-surface-container-low p-4">
                <div className="m3-overline">Zodiac</div>
                <TagPill color={zodiacMeta.color} className="mt-2">{zodiacMeta.glyph} {zodiac}</TagPill>
              </div>
            )}
            <div className="rounded-2xl bg-surface-container-low p-4">
              <div className="m3-overline">Relationship</div>
              <div className="mt-2 text-sm text-on-surface">{rel.emoji} {rel.label}</div>
            </div>
          </div>

          {gender.label !== '—' && (
            <div className="flex gap-2">
              <TagPill color={gender.color}>{gender.label}</TagPill>
            </div>
          )}

          {item.notes && (
            <div>
              <h2 className="m3-overline mb-2">Notes</h2>
              <p className="text-sm leading-relaxed text-on-surface-variant">{item.notes}</p>
            </div>
          )}

          {item.notification_preferences && item.notification_preferences.length > 0 && (
            <div>
              <h2 className="m3-overline mb-2">Notifications</h2>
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

      <Modal isOpen={isDeleting} onClose={() => setIsDeleting(false)} title="Confirm Delete" descriptionId="person-delete-description person-delete-warning">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-error-container text-on-error-container">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p id="person-delete-description" className="text-on-surface">Are you sure you want to delete <span className="font-semibold">{item.name}</span>?</p>
            <p id="person-delete-warning" className="mt-1 text-sm text-on-surface-variant">This action cannot be undone.</p>
          </div>
          <div className="flex gap-3 w-full mt-4">
            <button 
              type="button"
              onClick={() => setIsDeleting(false)}
              className="m3-button m3-button-outlined flex-1"
            >
              Cancel
            </button>
            <button 
              type="button"
              disabled={isPending}
              onClick={handleDelete}
              className="m3-button m3-button-danger flex-1"
            >
              {isPending ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  )
}
