'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, Datepicker, LoadingIndicator, Select, SelectOption, TextField } from 'material/react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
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
        <div className="flex justify-center py-20" role="status" aria-live="polite">
          <span className="sr-only">Loading subscription details</span>
          <LoadingIndicator size={32} ariaLabel="Loading subscription details" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Edit Subscription">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/subscriptions" className="mb-8 inline-flex min-h-12 items-center gap-2 text-primary hover:underline">
          <MaterialSymbol name="arrow_back" size={20} ariaHidden />
          Back
        </Link>

        <h1 className="m3-page-title mb-8">Edit {item.name}</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="grid gap-4">
            <div>
              <TextField className="w-full" variant="outlined" id="subscription-name" label="Name" required value={name} onInput={e => { setName(e.detail.value); setLogoUrl(''); setLogoDomain(''); setLogoPreviewUrl('') }} />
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
                value={renewalDate}
                onChange={event => setRenewalDate(event.detail.value)}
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
                  onChange={e => setCycle((e.detail.value ?? 'monthly') as typeof cycle)}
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
                  <TextField className="w-full" variant="outlined" id="subscription-repeat-count" label="Number of renewals" type="number" required value={endsValue} onInput={e => setEndsValue(e.detail.value)} placeholder="Number of renewals" />
                )}
                {ends === 'on_date' && (
                  <Datepicker
                    className="w-full"
                    variant="docked"
                    id="subscription-ends-date"
                    label="Subscription end date"
                    required
                    value={endsValue}
                    onChange={event => setEndsValue(event.detail.value)}
                  />
                )}
              </div>
            </div>
            <div>
              <TextField className="w-full" variant="outlined" type="multiline" id="subscription-notes" label="Notes" value={notes} onInput={e => setNotes(e.detail.value)} />
            </div>
          </section>

          <section className="grid gap-4">
            <h3 className="m3-type-title-medium-emphasized text-on-surface">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <Button type="submit" loading={loading} disabled={loading} variant="filled">
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}
