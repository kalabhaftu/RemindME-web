'use client'

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { M3DateTimeField } from '@/components/ui/M3DateTimeField'
import { M3AvatarPicker } from '@/components/ui/M3AvatarPicker'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button, Card, LoadingIndicator, Select, SelectOption, TextField } from 'material/react'
import type { TextFieldElement } from 'material/elements'
import { RELATIONSHIP_LABELS, GENDER_OPTIONS } from '@/lib/constants'
import { isCompleteLocalDateTime } from '@/lib/date-time-local'
import { validatePersonForm } from '@/lib/people-form-validation'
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
  const nameInputRef = useRef<TextFieldElement>(null)
  const birthdateFieldRef = useRef<HTMLFieldSetElement>(null)
  const customRelationshipInputRef = useRef<TextFieldElement>(null)
  const [gender, setGender] = useState('male')
  const [relationship, setRelationship] = useState('friend')
  const [customRelationship, setCustomRelationship] = useState('')
  const [notes, setNotes] = useState(() => searchParams.get('notes') ?? '')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [birthdateFieldError, setBirthdateFieldError] = useState('')
  const [customRelationshipFieldError, setCustomRelationshipFieldError] = useState('')
  const [pendingFocus, setPendingFocus] = useState<{ field: 'name' | 'birthdate' | 'customRelationship'; sequence: number } | null>(null)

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
    if (Object.keys(fieldErrors).length > 0) {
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
        <Link href="/people" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to People
        </Link>

        <h1 className="m3-page-title mb-6">Add a person</h1>

        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>
          )}

          <Card variant="filled" className="grid gap-5 p-5">
            <h3 className="m3-type-title-medium text-on-surface">Basic info</h3>

            <M3AvatarPicker value={avatarUrl} onChange={setAvatarUrl} onError={setError} />

            <div>
              <TextField className="w-full" variant="outlined" id="person-name" label="Full name" ref={nameInputRef} required value={name} error={Boolean(nameFieldError)} supportingText={nameFieldError || undefined}
                onInvalid={() => setNameFieldError('Enter a name.')}
                onInput={e => { setName(e.detail.value); if (e.detail.value.trim()) setNameFieldError('') }} placeholder="Full name" />
            </div>

            <M3DateTimeField id="person-birthdate" label="Birthdate and time" focusRef={birthdateFieldRef} dateVariant="modal" required value={birthdate} error={birthdateFieldError || undefined}
              onChange={value => { setBirthdate(value); if (isCompleteLocalDateTime(value)) setBirthdateFieldError('') }} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Select
                  id="person-gender"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Gender"
                  value={gender}
                  onChange={event => setGender(event.detail.value ?? 'male')}
                >
                  {GENDER_OPTIONS.map(({ value, label }) => (
                    <SelectOption key={value} value={value}>{label}</SelectOption>
                  ))}
                </Select>
              </div>
              <div>
                <Select
                  id="person-relationship"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Relationship"
                  value={relationship}
                  onChange={event => {
                    const value = event.detail.value ?? 'friend'
                    setRelationship(value)
                    if (value !== 'other') setCustomRelationshipFieldError('')
                  }}
                >
                  {Object.entries(RELATIONSHIP_LABELS).map(([value, { label }]) => (
                    <SelectOption key={value} value={value}>{label}</SelectOption>
                  ))}
                </Select>
              </div>
            </div>

            {relationship === 'other' && (
              <div>
                <TextField className="w-full" variant="outlined"
                  id="person-custom-relationship"
                  label="Custom relationship"
                  type="text"
                  ref={customRelationshipInputRef}
                  required
                  value={customRelationship}
                  error={Boolean(customRelationshipFieldError)}
                  supportingText={customRelationshipFieldError || undefined}
                  onInput={e => {
                    setCustomRelationship(e.detail.value)
                    if (e.detail.value.trim()) setCustomRelationshipFieldError('')
                  }}
                  placeholder="Relationship"
                />
              </div>
            )}

            <div>
                <TextField className="w-full" variant="outlined" type="multiline" id="person-notes" label="Notes" value={notes} onInput={e => setNotes(e.detail.value)} placeholder="Gift ideas, preferences..." />
            </div>
          </Card>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <p className="text-sm text-on-surface-variant">Saved per person — not shared across your list.</p>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button
            variant="filled"
            type="submit"
            loading={loading}
            disabled={loading}
          >
            {loading ? 'Saving…' : 'Add Person'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewPersonPage() {
  return (
    <Suspense fallback={<AppShell title="Add Person"><div className="m3-loading-state" role="status"><LoadingIndicator ariaLabel="Loading person form" /><span>Loading form…</span></div></AppShell>}>
      <NewPersonForm />
    </Suspense>
  )
}
