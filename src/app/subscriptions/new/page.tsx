'use client'

import { Suspense, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, Card, Datepicker, LoadingIndicator, Select, SelectOption, TextField } from 'material/react'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { BrandPicker } from '@/components/subscriptions/BrandPicker'
import { NotificationPrefsForm, useDefaultPrefs, useEditableDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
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
        <Link href="/subscriptions" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back to Subscriptions
        </Link>

        <h1 className="m3-page-title mb-6">Add a subscription</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <Card variant="filled" className="grid grid-cols-1 gap-5 p-5">
            <h3 className="m3-type-title-medium text-on-surface">Service</h3>

            <div>
              <TextField className="w-full" variant="outlined" id="subscription-name" label="Name" required value={name} error={Boolean(nameFieldError)} supportingText={nameFieldError || undefined}
                onInvalid={() => setNameFieldError('Enter a service name.')}
                onInput={e => { setName(e.detail.value); setLogoUrl(''); setLogoDomain(''); setLogoPreviewUrl(''); if (e.detail.value.trim()) setNameFieldError('') }}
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
              <Datepicker
                className="w-full"
                variant="docked"
                id="subscription-renewal"
                label="Renewal date"
                required
                supportingText={renewalDateFieldError || undefined}
                value={renewalDate}
                onChange={event => {
                  const value = event.detail.value
                  setRenewalDate(value)
                  if (value) setRenewalDateFieldError('')
                }}
              />
            </div>

            <div className="m3-subscription-billing-grid">
              <div>
                <TextField className="w-full" variant="outlined" id="subscription-amount" label="Amount" type="number" value={billingAmount} onInput={e => setBillingAmount(e.detail.value)} />
              </div>
              <div>
                <Select
                  id="subscription-currency"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Currency"
                  value={billingCurrency}
                  onChange={e => setBillingCurrency(e.detail.value ?? 'USD')}
                >
                  <SelectOption value="USD">USD</SelectOption>
                  <SelectOption value="EUR">EUR</SelectOption>
                  <SelectOption value="GBP">GBP</SelectOption>
                </Select>
              </div>
              <div className="m3-subscription-cycle">
                <Select
                  id="subscription-cycle"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Cycle"
                  value={cycle}
                  onChange={e => setCycle((e.detail.value ?? 'monthly') as 'weekly' | 'monthly' | 'yearly')}
                >
                  <SelectOption value="weekly">Weekly</SelectOption>
                  <SelectOption value="monthly">Monthly</SelectOption>
                  <SelectOption value="yearly">Yearly</SelectOption>
                </Select>
              </div>
            </div>

            <div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  id="subscription-ends"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Repeat for"
                  value={ends}
                  onChange={e => setEnds((e.detail.value ?? 'never') as typeof ends)}
                >
                  <SelectOption value="never">Forever</SelectOption>
                  <SelectOption value="after_occurrences">Number of renewals</SelectOption>
                  <SelectOption value="on_date">Until date</SelectOption>
                </Select>
                {ends === 'after_occurrences' && (
                  <TextField className="w-full" variant="outlined" id="subscription-repeat-count" label="Number of renewals" type="number" value={endsValue} onInput={e => setEndsValue(e.detail.value)} placeholder="Number of renewals" />
                )}
                {ends === 'on_date' && (
                  <Datepicker
                    className="w-full"
                    variant="docked"
                    id="subscription-ends-date"
                    label="Subscription end date"
                    value={endsValue}
                    onChange={event => setEndsValue(event.detail.value)}
                  />
                )}
              </div>
            </div>

            <div>
              <TextField className="w-full" variant="outlined" type="multiline" id="subscription-notes" label="Notes" value={notes} onInput={e => setNotes(e.detail.value)} />
            </div>
          </Card>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button variant="filled" type="submit" loading={loading} disabled={loading}>
            {loading ? 'Saving…' : 'Add Subscription'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}

export default function NewSubscriptionPage() {
  return (
    <Suspense fallback={<AppShell title="Add Subscription"><div className="m3-loading-state" role="status"><LoadingIndicator ariaLabel="Loading subscription form" /><span>Loading form…</span></div></AppShell>}>
      <NewSubscriptionForm />
    </Suspense>
  )
}
