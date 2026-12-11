'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@/components/ui/MaterialIcons'
import { M3DateField } from '@/components/ui/M3DateField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { BrandPicker } from '@/components/subscriptions/BrandPicker'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { getBrandfetchLogoUrl } from '@/lib/brandfetch'
import { applyTemplateNotificationDefaults } from '@/lib/notification-preferences'

function NewSubscriptionForm() {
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
  const [renewalDate, setRenewalDate] = useState('')
  const [billingAmount, setBillingAmount] = useState('')
  const [billingCurrency, setBillingCurrency] = useState('USD')
  const [cycle, setCycle] = useState<'weekly' | 'monthly' | 'yearly'>(() => {
    const templateFrequency = searchParams.get('frequency')
    return templateFrequency === 'weekly' || templateFrequency === 'yearly' ? templateFrequency : 'monthly'
  })
  const [notes, setNotes] = useState(() => searchParams.get('notes') ?? '')
  const [logoUrl, setLogoUrl] = useState('')
  const [logoDomain, setLogoDomain] = useState('')
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('')
  const [ends, setEnds] = useState<'never' | 'after_occurrences' | 'on_date'>(() => {
    const templateEnds = searchParams.get('ends')
    return templateEnds === 'after_occurrences' || templateEnds === 'on_date' ? templateEnds : 'never'
  })
  const [endsValue, setEndsValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [nameFieldError, setNameFieldError] = useState('')
  const [renewalDateFieldError, setRenewalDateFieldError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !renewalDate) {
      setNameFieldError(name.trim() ? '' : 'Enter a service name.')
      setRenewalDateFieldError(renewalDate ? '' : 'Choose a renewal date.')
      setError('Name and renewal date are required.')
      return
    }
    setNameFieldError('')
    setRenewalDateFieldError('')
    setLoading(true)
    setError('')
    try {
      const freq = cycle === 'weekly' ? 'weekly' : cycle === 'yearly' ? 'yearly' : 'monthly'
      await createReminder({
        name: name.trim(),
        category: 'subscription',
        notes: notes || undefined,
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
        notification_preferences: prefsMatrixToPayload(prefsMatrix),
      })
      router.push('/subscriptions')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create subscription')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell title="Add Subscription">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/subscriptions" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to Subscriptions
        </Link>

        <h1 className="m3-page-title mb-1">Add a subscription</h1>
        <p className="text-sm text-on-surface-variant mb-8">Search a service name or website, then choose the matching brand and domain.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="m3-card grid grid-cols-1 gap-5 p-5">
            <h3 className="m3-type-title-medium text-on-surface">Service</h3>

            <div>
              <M3TextField id="subscription-name" label="Name" required value={name} error={nameFieldError || undefined}
                onInvalid={() => setNameFieldError('Enter a service name.')}
                onChange={e => { setName(e.target.value); setLogoUrl(''); setLogoDomain(''); setLogoPreviewUrl(''); if (e.target.value.trim()) setNameFieldError('') }}
                placeholder="Service name" />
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
                error={renewalDateFieldError || undefined}
                value={renewalDate}
                onChange={value => { setRenewalDate(value); if (value) setRenewalDateFieldError('') }}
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
                <M3SelectField id="subscription-cycle" value={cycle} onChange={e => setCycle(e.target.value as 'weekly' | 'monthly' | 'yearly')}>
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
                  <M3TextField id="subscription-repeat-count" label="Number of renewals" type="number" min="1" value={endsValue} onChange={e => setEndsValue(e.target.value)} placeholder="Number of renewals" />
                )}
                {ends === 'on_date' && (
                  <M3DateField
                    id="subscription-ends-date"
                    label="Subscription end date"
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
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <M3Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Saving...' : 'Add Subscription'}
          </M3Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewSubscriptionPage() {
  return (
    <Suspense fallback={<AppShell title="Add Subscription"><div className="m3-loading-state" role="status">Loading form…</div></AppShell>}>
      <NewSubscriptionForm />
    </Suspense>
  )
}
