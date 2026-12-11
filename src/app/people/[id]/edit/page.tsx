'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { prefsFromItem } from '@/lib/prefs-utils'
import { RELATIONSHIP_LABELS, GENDER_OPTIONS } from '@/lib/constants'
import { isCompleteLocalDateTime } from '@/lib/date-time-local'
import { ReminderItemWithDetails } from '@/app/actions/reminders'

export default function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
  const [name, setName] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const birthdateFieldRef = useRef<HTMLFieldSetElement>(null)
  const [gender, setGender] = useState('male')
  const [relationship, setRelationship] = useState('friend')
  const [customRelationship, setCustomRelationship] = useState('')
  const [notes, setNotes] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [birthdateFieldError, setBirthdateFieldError] = useState('')

  useEffect(() => {
    params.then(({ id }) => {
      getReminder(id).then(data => {
        if (!data || data.category !== 'person') {
          router.push('/people')
          return
        }
        setItem(data)
        setName(data.name)
        setNotes(data.notes ?? '')
        const p = data.person_details
        if (p) {
          setBirthdate(p.birthdate ? (p.birthdate.length === 10 ? `${p.birthdate}T00:00` : p.birthdate.slice(0, 16)) : '')
          setGender(p.gender ?? 'male')
          setRelationship(p.relationship ?? 'friend')
          setCustomRelationship(p.custom_relationship ?? '')
          setAvatarUrl(p.avatar_url ?? '')
        }
        setPrefsMatrix(prefsFromItem(data))
      })
    })
  }, [params, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!item || !name.trim() || !isCompleteLocalDateTime(birthdate)) {
      setNameFieldError(name.trim() ? '' : 'Enter a name.')
      setBirthdateFieldError(isCompleteLocalDateTime(birthdate) ? '' : 'Choose the birth date and time.')
      setError('Name, birthdate, and time are required.')
      if (!name.trim()) nameInputRef.current?.focus()
      else if (!isCompleteLocalDateTime(birthdate)) birthdateFieldRef.current?.focus()
      return
    }
    setNameFieldError('')
    setBirthdateFieldError('')
    setLoading(true)
    setError('')
    try {
      await updateReminder(item.id, {
        name: name.trim(),
        notes,
        person_details: {
          birthdate,
          gender: gender as 'male' | 'female' | 'nonbinary' | 'unspecified',
          relationship: relationship as 'family' | 'partner' | 'friend' | 'colleague' | 'other',
          custom_relationship: relationship === 'other' ? customRelationship.trim() : undefined,
          avatar_url: avatarUrl || undefined,
        },
        notification_preferences: prefsMatrix ? prefsMatrixToPayload(prefsMatrix) : [],
      })
      router.push(`/people/${item.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update')
    } finally {
      setLoading(false)
    }
  }

  if (!item || !prefsMatrix) {
    return (
      <AppShell title="Edit Person">
        <div className="flex justify-center py-20">
          <div role="status" aria-label="Loading person" className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Person">
      <div className="mx-auto w-full max-w-3xl">
        <Link href={`/people/${item.id}`} className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back
        </Link>

        <h1 className="m3-page-title mb-8">Edit {item.name}</h1>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="grid gap-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-on-surface-variant text-xs">No image</span>
                )}
              </div>
              <div className="flex-1">
                <label htmlFor="person-avatar" className="m3-type-label-large mb-2 block text-on-surface-variant">Avatar</label>
                <input
                  id="person-avatar"
                  type="file"
                  accept="image/*"
                  disabled={uploadingAvatar}
                  onChange={async e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingAvatar(true);
                    try {
                      const formData = new FormData();
                      formData.append('file', file);
                      const res = await fetch('/api/cloudinary/upload', {
                        method: 'POST',
                        body: formData,
                      });
                      if (res.ok) {
                        const data = await res.json();
                        if (data.url) setAvatarUrl(data.url);
                      } else {
                        setError('Failed to upload image');
                      }
                    } catch (err) {
                      setError('Error uploading image');
                    } finally {
                      setUploadingAvatar(false);
                    }
                  }}
                  className="block w-full text-sm text-on-surface-variant file:me-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-medium file:bg-surface-container-low file:text-on-surface hover:file:bg-surface-container-high transition-colors"
                />
              </div>
            </div>

            <div>
              <M3TextField id="person-name" label="Full name" inputRef={nameInputRef} required value={name} error={nameFieldError || undefined}
                onChange={e => { setName(e.target.value); if (e.target.value.trim()) setNameFieldError('') }} />
            </div>
            <M3DateTimeField id="person-birthdate" label="Birthdate and time" focusRef={birthdateFieldRef} dateVariant="modal" required value={birthdate} error={birthdateFieldError || undefined}
              onChange={value => { setBirthdate(value); if (isCompleteLocalDateTime(value)) setBirthdateFieldError('') }} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="person-gender" className="m3-type-label-large mb-2 block text-on-surface-variant">Gender</label>
                <M3SelectField id="person-gender" value={gender} onChange={e => setGender(e.target.value)}>
                  {GENDER_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </M3SelectField>
              </div>
              <div>
                <label htmlFor="person-relationship" className="m3-type-label-large mb-2 block text-on-surface-variant">Relationship</label>
                <M3SelectField id="person-relationship" value={relationship} onChange={e => setRelationship(e.target.value)}>
                  {Object.entries(RELATIONSHIP_LABELS).map(([key, { label }]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </M3SelectField>
              </div>
            </div>

            {relationship === 'other' && (
              <div>
                <M3TextField
                  id="person-custom-relationship"
                  label="Custom relationship"
                  type="text"
                  required
                  value={customRelationship}
                  onChange={e => setCustomRelationship(e.target.value)}
                  placeholder="Relationship"
                />
              </div>
            )}
            <div>
              <M3TextField as="textarea" id="person-notes" label="Notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium-emphasized text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button type="submit" disabled={loading}
            className="m3-button w-full">
            {loading ? 'Saving...' : 'Save Changes'}
          </M3Button>
        </form>
      </div>
    </AppShell>
  )
}
