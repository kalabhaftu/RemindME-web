'use client'

import { Suspense, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { CustomSelect } from '@/components/forms/CustomSelect'
import { RELATIONSHIP_LABELS, GENDER_OPTIONS } from '@/lib/constants'
import { isCompleteLocalDateTime } from '@/lib/date-time-local'
import { applyTemplateNotificationDefaults } from '@/lib/notification-preferences'

function NewPersonForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultPrefs = useDefaultPrefs()
  const templateChannels = searchParams.get('channels')
  const templateLeadTime = searchParams.get('lead_time')
  const templatePrefs = useMemo(() => applyTemplateNotificationDefaults(
    defaultPrefs,
    templateChannels === null ? null : templateChannels.split(',').filter(Boolean),
    templateLeadTime,
  ), [defaultPrefs, templateChannels, templateLeadTime])
  const [prefsMatrix, setPrefsMatrix] = useEditableDefaultPrefs(templatePrefs)

  const [name, setName] = useState(() => searchParams.get('name') ?? '')
  const [birthdate, setBirthdate] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const birthdateFieldRef = useRef<HTMLFieldSetElement>(null)
  const [gender, setGender] = useState('male')
  const [relationship, setRelationship] = useState('friend')
  const [customRelationship, setCustomRelationship] = useState('')
  const [notes, setNotes] = useState(() => searchParams.get('notes') ?? '')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [birthdateFieldError, setBirthdateFieldError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !isCompleteLocalDateTime(birthdate)) {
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
      await createReminder({
        name: name.trim(),
        category: 'person',
        notes: notes || undefined,
        person_details: {
          birthdate,
          gender: gender as 'male' | 'female' | 'nonbinary' | 'unspecified',
          relationship: relationship as 'family' | 'partner' | 'friend' | 'colleague' | 'other',
          custom_relationship: relationship === 'other' ? customRelationship.trim() : undefined,
          avatar_url: avatarUrl || undefined,
        },
        recurrence_rules: {
          frequency: 'yearly',
          interval_count: 1,
          ends: 'never',
        },
        notification_preferences: prefsMatrixToPayload(prefsMatrix),
      })
      router.push('/people')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create person')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell title="Add Person">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/people" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to People
        </Link>

        <h1 className="m3-page-title mb-1">Add a person</h1>
        <p className="text-sm text-on-surface-variant mb-8">We&apos;ll track their age, zodiac sign, and days until their next birthday automatically.</p>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>
          )}

          <section className="m3-card grid gap-5 p-5">
            <h3 className="m3-type-title-medium text-on-surface">Basic info</h3>

            <div className="flex items-center gap-4">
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
                    } catch {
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
                onInvalid={() => setNameFieldError('Enter a name.')}
                onChange={e => { setName(e.target.value); if (e.target.value.trim()) setNameFieldError('') }} placeholder="Full name" />
            </div>

            <M3DateTimeField id="person-birthdate" label="Birthdate and time" focusRef={birthdateFieldRef} dateVariant="modal" required value={birthdate} error={birthdateFieldError || undefined}
              onChange={value => { setBirthdate(value); if (isCompleteLocalDateTime(value)) setBirthdateFieldError('') }} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="person-gender" className="m3-type-label-large mb-2 block text-on-surface-variant">Gender</label>
                <CustomSelect
                  id="person-gender"
                  value={gender}
                  onChange={setGender}
                  options={GENDER_OPTIONS.map(({ value, label }) => ({ value, label }))}
                />
              </div>
              <div>
                <label htmlFor="person-relationship" className="m3-type-label-large mb-2 block text-on-surface-variant">Relationship</label>
                <CustomSelect
                  id="person-relationship"
                  value={relationship}
                  onChange={setRelationship}
                  options={Object.entries(RELATIONSHIP_LABELS).map(([value, { label }]) => ({ value, label }))}
                />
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
                <M3TextField as="textarea" id="person-notes" label="Notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Gift ideas, preferences..." />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <p className="text-sm text-on-surface-variant">Saved per person — not shared across your list.</p>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Saving...' : 'Add Person'}
          </M3Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewPersonPage() {
  return (
    <Suspense fallback={<AppShell title="Add Person"><div className="m3-loading-state" role="status">Loading form…</div></AppShell>}>
      <NewPersonForm />
    </Suspense>
  )
}
