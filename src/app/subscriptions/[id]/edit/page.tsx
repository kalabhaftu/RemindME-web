'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getReminder, updateReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { NotificationPrefsForm, prefsMatrixToPayload, PrefsMatrix } from '@/components/forms/NotificationPrefs'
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
        notes: notes || undefined,
        color_accent: colorAccent || undefined,
        subscription_details: {
          logo_url: logoUrl || undefined,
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
      router.refresh()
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

          <section className="m3-card grid gap-5 p-5">
            {logoUrl && (
              <div className="flex items-center gap-3 p-3 bg-surface-container-lowest rounded-lg">
                <img src={logoUrl} alt="" className="w-10 h-10 rounded-lg object-contain" />
              </div>
            )}
            <div>
              <label htmlFor="subscription-name" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Name *</label>
              <input id="subscription-name" type="text" required value={name} onChange={e => setName(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3" />
            </div>
            <div>
              <label htmlFor="subscription-renewal" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Renewal date & time *</label>
              <input id="subscription-renewal" type="date" required value={renewalDate} onChange={e => setRenewalDate(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3" />
            </div>
            <div className="m3-subscription-billing-grid">
              <div>
                <label htmlFor="subscription-amount" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Amount</label>
                <input id="subscription-amount" type="number" step="0.01" value={billingAmount} onChange={e => setBillingAmount(e.target.value)}
                  className="m3-field w-full rounded-lg px-4 py-3" />
              </div>
              <div>
                <label htmlFor="subscription-currency" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Currency</label>
                <select id="subscription-currency" value={billingCurrency} onChange={e => setBillingCurrency(e.target.value)}
                  className="m3-field w-full rounded-lg px-4 py-3">
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div className="m3-subscription-cycle">
                <label htmlFor="subscription-cycle" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Cycle</label>
                <select id="subscription-cycle" value={cycle} onChange={e => setCycle(e.target.value as typeof cycle)}
                  className="m3-field w-full rounded-lg px-4 py-3">
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="subscription-ends" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Repeat for</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select id="subscription-ends" value={ends} onChange={e => setEnds(e.target.value as typeof ends)}
                  className="m3-field w-full rounded-lg px-4 py-3 text-sm">
                  <option value="never">Forever</option>
                  <option value="after_occurrences">Number of renewals</option>
                  <option value="on_date">Until date</option>
                </select>
                {ends === 'after_occurrences' && (
                  <input type="number" min="1" required value={endsValue} onChange={e => setEndsValue(e.target.value)} placeholder="Number of renewals" aria-label="Number of renewals"
                    className="m3-field w-full rounded-lg px-3 py-3 text-sm" />
                )}
                {ends === 'on_date' && (
                  <input type="date" required value={endsValue} onChange={e => setEndsValue(e.target.value)} aria-label="Subscription end date"
                    className="m3-field w-full rounded-lg px-3 py-3 text-sm" />
                )}
              </div>
            </div>
            <div>
              <label htmlFor="subscription-notes" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Notes</label>
              <textarea id="subscription-notes" value={notes} onChange={e => setNotes(e.target.value)} rows={2}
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
