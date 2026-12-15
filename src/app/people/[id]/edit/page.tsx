'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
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
import { validatePersonForm } from '@/lib/people-form-validation'
import { ReminderItemWithDetails } from '@/app/actions/reminders'

export default function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [personEditPath, setPersonEditPath] = useState('/people')
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
  const [name, setName] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const birthdateFieldRef = useRef<HTMLFieldSetElement>(null)
  const customRelationshipInputRef = useRef<HTMLInputElement>(null)
  const [gender, setGender] = useState('male')
  const [relationship, setRelationship] = useState('friend')
  const [customRelationship, setCustomRelationship] = useState('')
  const [notes, setNotes] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loadRequiresSignIn, setLoadRequiresSignIn] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [nameFieldError, setNameFieldError] = useState('')
  const [birthdateFieldError, setBirthdateFieldError] = useState('')
  const [customRelationshipFieldError, setCustomRelationshipFieldError] = useState('')
  const [pendingFocus, setPendingFocus] = useState<{ field: 'name' | 'birthdate' | 'customRelationship'; sequence: number } | null>(null)

  useEffect(() => {
    let active = true
    const loadPerson = async () => {
      setLoadError('')
      setLoadRequiresSignIn(false)
      try {
        const { id } = await params
        if (active) setPersonEditPath(`/people/${encodeURIComponent(id)}/edit`)
        const data = await getReminder(id)
        if (!active) return
        if (!data) {
          setLoadError('This person could not be found or loaded. Check your connection and try again.')
          return
        }
        if (data.category !== 'person') {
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
      } catch (loadErr) {
        if (!active) return
        const unauthorized = loadErr instanceof Error && loadErr.message === 'Unauthorized'
        setLoadRequiresSignIn(unauthorized)
        setLoadError(unauthorized
          ? 'Your session may have expired. Sign in again, then retry loading this person.'
          : 'This person could not be loaded. Check your connection and try again.')
      }
    }
    void loadPerson()
    return () => { active = false }
  }, [params, router, loadAttempt])

  useEffect(() => {
    if (!pendingFocus) return
    const target = pendingFocus.field === 'name'
      ? nameInputRef.current
      : pendingFocus.field === 'birthdate'
        ? birthdateFieldRef.current
        : customRelationshipInputRef.current
    target?.focus()
  }, [pendingFocus])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const fieldErrors = validatePersonForm({ name, birthdate, relationship, customRelationship })
    if (!item || Object.keys(fieldErrors).length > 0) {
      setNameFieldError(fieldErrors.name ?? '')
      setBirthdateFieldError(fieldErrors.birthdate ?? '')
      setCustomRelationshipFieldError(fieldErrors.customRelationship ?? '')
      setError('')
      const field = fieldErrors.name ? 'name' : fieldErrors.birthdate ? 'birthdate' : 'customRelationship'
      setPendingFocus(current => ({ field, sequence: (current?.sequence ?? 0) + 1 }))
      return
    }
    setNameFieldError('')
    setBirthdateFieldError('')
    setCustomRelationshipFieldError('')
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

  if (loadError) {
    return (
      <AppShell title="Edit Person">
        <section className="m3-card mx-auto grid w-full max-w-3xl justify-items-start gap-4 p-5" aria-labelledby="person-load-error-title">
          <h1 id="person-load-error-title" className="m3-section-heading">Couldn&apos;t load this person</h1>
          <p className="m3-system-state-description" role="alert">{loadError}</p>
          <div className="flex flex-wrap gap-3">
            {loadRequiresSignIn ? (
              <Link href={`/login?next=${encodeURIComponent(personEditPath)}`} className="m3-button m3-button-tonal">Sign in</Link>
            ) : (
              <M3Button variant="tonal" onClick={() => setLoadAttempt(attempt => attempt + 1)}>Try again</M3Button>
            )}
            <Link href="/people" className="m3-button m3-button-text">Back to People</Link>
          </div>
        </section>
      </AppShell>
    )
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
                  <Image src={avatarUrl} alt="Avatar" width={64} height={64} unoptimized className="h-full w-full object-cover" />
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
                    const input = e.currentTarget
                    const file = input.files?.[0]
                    input.value = ''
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
                        if (typeof data.url === 'string' && data.url) {
                          setAvatarUrl(data.url)
                          setError('')
                        } else {
                          setError('Image upload failed. Choose the image again to retry.')
                        }
                      } else {
                        setError('Image upload failed. Choose the image again to retry.')
                      }
                    } catch {
                      setError('Image upload failed. Choose the image again to retry.')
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
                <M3SelectField id="person-relationship" value={relationship} onChange={e => {
                  setRelationship(e.target.value)
                  if (e.target.value !== 'other') setCustomRelationshipFieldError('')
                }}>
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
                  inputRef={customRelationshipInputRef}
                  required
                  value={customRelationship}
                  error={customRelationshipFieldError || undefined}
                  onChange={e => {
                    setCustomRelationship(e.target.value)
                    if (e.target.value.trim()) setCustomRelationshipFieldError('')
                  }}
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
