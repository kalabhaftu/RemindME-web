'use client'


import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, Card, LoadingIndicator, Select, SelectOption, Snackbar, TextField } from 'material/react'
import type { TextFieldElement } from 'material/elements'
import styles from './page.module.css'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { M3AvatarPicker } from '@/components/ui/M3AvatarPicker'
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
  const nameInputRef = useRef<TextFieldElement>(null)
  const birthdateFieldRef = useRef<HTMLFieldSetElement>(null)
  const customRelationshipInputRef = useRef<TextFieldElement>(null)
  const [gender, setGender] = useState('male')
  const [relationship, setRelationship] = useState('friend')
  const [customRelationship, setCustomRelationship] = useState('')
  const [notes, setNotes] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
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
    if (target instanceof HTMLFieldSetElement) target.focus()
    else target?.shadowRoot?.querySelector('input')?.focus()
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
        <Card variant="outlined" className="mx-auto w-full max-w-[600px]">
          <section className="grid justify-items-start gap-4 p-5" aria-labelledby="person-load-error-title">
            <h1 id="person-load-error-title" className="m3-section-heading">Couldn&apos;t load this person</h1>
            <p className="m3-system-state-description" role="alert">{loadError}</p>
            <div className="flex flex-wrap gap-3">
              {loadRequiresSignIn ? (
                <Link href={`/login?next=${encodeURIComponent(personEditPath)}`}>Sign in</Link>
              ) : (
                <Button variant="tonal" onClick={() => setLoadAttempt(attempt => attempt + 1)}>Try again</Button>
              )}
              <Link href="/people">Back to People</Link>
            </div>
          </section>
        </Card>
      </AppShell>
    )
  }

  if (!item || !prefsMatrix) {
    return (
      <AppShell title="Edit Person">
        <div className="flex justify-center py-20" role="status" aria-live="polite">
          <LoadingIndicator ariaLabel="Loading person details" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Person">
      <div className="mx-auto w-full max-w-[600px]">
        <Link href={`/people/${item.id}`} className="mb-4">Back</Link>

        <h1 className="sr-only">Edit Person</h1>
        <Snackbar message={error} dismissible open={Boolean(error)} onClose={() => setError('')} />

        <form noValidate onSubmit={handleSubmit} className="space-y-6">

          <section className="grid gap-4">
            <M3AvatarPicker value={avatarUrl} onChange={setAvatarUrl} onError={setError} />

            <div>
              <TextField variant="outlined" className="block w-full" id="person-name" label="Full name" ref={nameInputRef} required value={name} error={Boolean(nameFieldError)} supportingText={nameFieldError || undefined}
                onInput={({ detail: { value } }) => { setName(value); if (value.trim()) setNameFieldError('') }} />
            </div>
            <M3DateTimeField id="person-birthdate" label="Birthdate and time" focusRef={birthdateFieldRef} dateVariant="modal" required value={birthdate} error={birthdateFieldError || undefined}
              onChange={value => { setBirthdate(value); if (isCompleteLocalDateTime(value)) setBirthdateFieldError('') }} />
            <div className="grid gap-4">
              <div>
                <Select variant="outlined"
                  id="person-gender"
                  label="Gender"
                  value={gender}
                  onChange={event => setGender(event.detail.value ?? '')}
                  > {GENDER_OPTIONS.map(({ value, label }) => <SelectOption key={value} value={value}>{label}</SelectOption>)} </Select>
              </div>
              <div>
                <Select variant="outlined"
                  id="person-relationship"
                  label="Relationship"
                  value={relationship}
                  onChange={event => {
                    const value = event.detail.value ?? ''
                    setRelationship(value)
                    if (value !== 'other') setCustomRelationshipFieldError('')
                  }}
                  > {Object.entries(RELATIONSHIP_LABELS).map(([value, { label }]) => <SelectOption key={value} value={value}>{label}</SelectOption>)} </Select>
              </div>
            </div>

            {relationship === 'other' && (
              <div>
                <TextField variant="outlined" className="block w-full"
                  id="person-custom-relationship"
                  label="Custom relationship"
                  type="text"
                  ref={customRelationshipInputRef}
                  required
                  value={customRelationship}
                  error={Boolean(customRelationshipFieldError)}
                  supportingText={customRelationshipFieldError || undefined}
                  onInput={({ detail: { value } }) => {
                    setCustomRelationship(value)
                    if (value.trim()) setCustomRelationshipFieldError('')
                  }}
                  placeholder="Relationship"
                />
              </div>
            )}
            <div>
              <TextField variant="outlined" className="block w-full" type="multiline" id="person-notes" label="Notes" value={notes} onInput={(event) => setNotes(event.detail.value)} />
            </div>
          </section>

          <section className="grid gap-4">
            <h2 className="m3-type-title-medium-emphasized text-on-surface">Notification preferences</h2>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button type="submit" size="m" disabled={loading} className={styles.save}>
            {loading ? <><LoadingIndicator size={20} /> Saving...</> : 'Save Changes'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}
