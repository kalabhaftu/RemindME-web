'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { M3DateField } from '@/components/ui/M3DateField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { BrandPicker } from '@/components/subscriptions/BrandPicker'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
import { getBrandfetchLogoUrl } from '@/lib/brandfetch'
import { prefsFromItem } from '@/lib/prefs-utils'
import { ReminderItemWithDetails } from '@/app/actions/reminders'

export default function EditSubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [item, setItem] = useState<ReminderItemWithDetails | null>(null)
  const [prefsMatrix, setPrefsMatrix] = useState<PrefsMatrix | null>(null)
  const [name, setName] = useState('')
  const [renewalDate, setRenewalDate] = useState('')
  const [billingAmount, setBillingAmount] = useState('')
  const [billingCurrency, setBillingCurrency] = useState('USD')
  const [cycle, setCycle] = useState<'weekly' | 'monthly' | 'yearly'>('monthly')
  const [notes, setNotes] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [logoDomain, setLogoDomain] = useState('')
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('')
  const [colorAccent, setColorAccent] = useState('')
  const [ends, setEnds] = useState<'never' | 'after_occurrences' | 'on_date'>('never')
  const [endsValue, setEndsValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    params.then(({ id }) => {
      getReminder(id).then(data => {
        if (!data || data.category !== 'subscription') {
          router.push('/subscriptions')
          return
        }
        setItem(data)
        setName(data.name)
        setNotes(data.notes ?? '')
        const s = data.subscription_details
        if (s) {
          setRenewalDate(s.renewal_date ? s.renewal_date.slice(0, 10) : '')
          setBillingAmount(s.billing_amount?.toString() ?? '')
          setBillingCurrency(s.billing_currency ?? 'USD')
          setCycle((s.cycle as 'weekly' | 'monthly' | 'yearly') ?? 'monthly')
          setLogoUrl(s.logo_url ?? '')
          setLogoDomain(s.logo_domain ?? '')
          setLogoPreviewUrl('')
          setColorAccent(data.color_accent ?? '')
        }
        const rr = data.recurrence_rules
        if (rr) {
          setEnds(rr.ends)
          setEndsValue(rr.ends_value ?? '')
        }
        setPrefsMatrix(prefsFromItem(data))
      })
    })
  }, [params, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!item || !name.trim() || !renewalDate) {
      setError('Name and renewal date are required.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const freq = cycle === 'weekly' ? 'weekly' : cycle === 'yearly' ? 'yearly' : 'monthly'
      await updateReminder(item.id, {
        name: name.trim(),
        notes,
        color_accent: colorAccent || undefined,
        subscription_details: {
          logo_url: getBrandfetchLogoUrl(logoDomain) ?? (logoUrl || undefined),
          logo_domain: logoDomain || undefined,
          billing_amount: billingAmount ? parseFloat(billingAmount) : undefined,
          billing_currency: billingCurrency,
          renewal_date: renewalDate,
          cycle,
        },
        recurrence_rules: {
          frequency: freq as 'weekly' | 'monthly' | 'yearly',
          interval_count: 1,
          ends,
          ends_value: ends !== 'never' ? endsValue : undefined,
        },
        notification_preferences: prefsMatrix ? prefsMatrixToPayload(prefsMatrix) : [],
      })
      router.push('/subscriptions')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update')
    } finally {
      setLoading(false)
    }
  }

  if (!item || !prefsMatrix) {
    return (
      <AppShell title="Edit Subscription">
        <div className="flex justify-center py-20">
          <div role="status" aria-label="Loading subscription" className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Subscription">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/subscriptions" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back
        </Link>

        <h1 className="m3-page-title mb-8">Edit {item.name}</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="grid gap-4">
            <div>
              <M3TextField id="subscription-name" label="Name" required value={name} onChange={e => { setName(e.target.value); setLogoUrl(''); setLogoDomain(''); setLogoPreviewUrl('') }} />
              <BrandPicker
                name={name}
                logoUrl={logoUrl}
                logoDomain={logoDomain}
                previewUrl={logoPreviewUrl}
                onSelect={({ domain, icon }) => {
                  setLogoDomain(domain)
                  setLogoPreviewUrl(icon)
                  setLogoUrl(getBrandfetchLogoUrl(domain) ?? icon)
                }}
              />
            </div>
            <div>
              <M3DateField
                id="subscription-renewal"
                label="Renewal date"
                required
                value={renewalDate}
                onChange={setRenewalDate}
              />
            </div>
            <div className="m3-subscription-billing-grid">
              <div>
                <M3TextField id="subscription-amount" label="Amount" type="number" step="0.01" value={billingAmount} onChange={e => setBillingAmount(e.target.value)} />
              </div>
              <div>
                <label htmlFor="subscription-currency" className="m3-type-label-large mb-2 block text-on-surface-variant">Currency</label>
                <M3SelectField id="subscription-currency" value={billingCurrency} onChange={e => setBillingCurrency(e.target.value)}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </M3SelectField>
              </div>
              <div className="m3-subscription-cycle">
                <label htmlFor="subscription-cycle" className="m3-type-label-large mb-2 block text-on-surface-variant">Cycle</label>
                <M3SelectField id="subscription-cycle" value={cycle} onChange={e => setCycle(e.target.value as typeof cycle)}>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </M3SelectField>
              </div>
            </div>
            <div>
              <label htmlFor="subscription-ends" className="m3-type-label-large mb-2 block text-on-surface-variant">Repeat for</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <M3SelectField id="subscription-ends" value={ends} onChange={e => setEnds(e.target.value as typeof ends)}>
                  <option value="never">Forever</option>
                  <option value="after_occurrences">Number of renewals</option>
                  <option value="on_date">Until date</option>
                </M3SelectField>
                {ends === 'after_occurrences' && (
                  <M3TextField id="subscription-repeat-count" label="Number of renewals" type="number" min="1" required value={endsValue} onChange={e => setEndsValue(e.target.value)} placeholder="Number of renewals" />
                )}
                {ends === 'on_date' && (
                  <M3DateField
                    id="subscription-ends-date"
                    label="Subscription end date"
                    required
                    value={endsValue}
                    onChange={setEndsValue}
                  />
                )}
              </div>
            </div>
            <div>
              <M3TextField as="textarea" id="subscription-notes" label="Notes" value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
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
