'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { prefsFromItem } from '@/lib/prefs-utils'
import { RELATIONSHIP_LABELS, GENDER_OPTIONS } from '@/lib/constants'
import { ReminderItemWithDetails } from '@/app/actions/reminders'

export default function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
  const [name, setName] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const [gender, setGender] = useState('male')
  const [relationship, setRelationship] = useState('friend')
  const [customRelationship, setCustomRelationship] = useState('')
  const [notes, setNotes] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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
    if (!item || !name.trim() || !birthdate) {
      setError('Name and birthdate are required.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await updateReminder(item.id, {
        name: name.trim(),
        notes: notes || undefined,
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
      router.refresh()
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="m3-card grid gap-5 p-5">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-on-surface-variant text-xs">No image</span>
                )}
              </div>
              <div className="flex-1">
                <label htmlFor="person-avatar" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Avatar</label>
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
                  className="block w-full text-sm text-on-surface-variant file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-medium file:bg-surface-container-low file:text-on-surface hover:file:bg-surface-container-high transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="person-name" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Full name *</label>
              <input id="person-name" type="text" required value={name} onChange={e => setName(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3" />
            </div>
            <div>
              <label htmlFor="person-birthdate" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Birthdate & time *</label>
              <input id="person-birthdate" type="datetime-local" required value={birthdate} onChange={e => setBirthdate(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="person-gender" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Gender</label>
                <select id="person-gender" value={gender} onChange={e => setGender(e.target.value)}
                  className="m3-field w-full rounded-lg px-4 py-3">
                  {GENDER_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="person-relationship" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Relationship</label>
                <select id="person-relationship" value={relationship} onChange={e => setRelationship(e.target.value)}
                  className="m3-field w-full rounded-lg px-4 py-3">
                  {Object.entries(RELATIONSHIP_LABELS).map(([key, { label }]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {relationship === 'other' && (
              <div>
                <label htmlFor="person-custom-relationship" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Custom Relationship</label>
                <input
                  id="person-custom-relationship"
                  type="text"
                  required
                  value={customRelationship}
                  onChange={e => setCustomRelationship(e.target.value)}
                  placeholder="Relationship"
                  className="m3-field w-full rounded-lg px-4 py-3 text-on-surface placeholder:text-on-surface-variant placeholder:opacity-70"
                />
              </div>
            )}
            <div>
              <label htmlFor="person-notes" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Notes</label>
              <textarea id="person-notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                className="m3-field w-full resize-none rounded-lg px-4 py-3" />
            </div>
          </section>

          <section className="m3-card grid gap-5 p-5">
            <h3 className="text-sm uppercase tracking-wide font-medium text-on-surface-variant">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <button type="submit" disabled={loading}
            className="m3-button w-full disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </AppShell>
  )
}
