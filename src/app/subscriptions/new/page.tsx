'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createReminder } from '@/app/actions/reminders'
import { AppShell } from '@/components/AppShell'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { NotificationPrefsForm, useDefaultPrefs, prefsMatrixToPayload } from '@/components/forms/NotificationPrefs'

type BrandSearchMatch = { name: string; domain: string; icon: string }

export default function NewSubscriptionPage() {
  const router = useRouter()
  const defaultPrefs = useDefaultPrefs()
  const [prefsMatrix, setPrefsMatrix] = useState(defaultPrefs)

  useEffect(() => { setPrefsMatrix(defaultPrefs) }, [defaultPrefs])

  const [name, setName] = useState('')
  const [renewalDate, setRenewalDate] = useState('')
  const [billingAmount, setBillingAmount] = useState('')
  const [billingCurrency, setBillingCurrency] = useState('USD')
  const [cycle, setCycle] = useState<'weekly' | 'monthly' | 'yearly'>('monthly')
  const [notes, setNotes] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [logoDomain, setLogoDomain] = useState('')
  const [logoMatches, setLogoMatches] = useState<BrandSearchMatch[]>([])
  const [logoSearchComplete, setLogoSearchComplete] = useState(false)
  const [resolvingLogo, setResolvingLogo] = useState(false)
  const [ends, setEnds] = useState<'never' | 'after_occurrences' | 'on_date'>('never')
  const [endsValue, setEndsValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const nameParam = params.get('name')
    const notesParam = params.get('notes')
    if (nameParam) setName(nameParam)
    if (notesParam) setNotes(notesParam)
  }, [])

  const resolveLogo = async () => {
    if (!name.trim()) return
    const clientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID
    if (!clientId) {
      setLogoSearchComplete(true)
      return
    }
    setLogoSearchComplete(false)
    setLogoMatches([])
    setResolvingLogo(true)
    try {
      const res = await fetch(`https://api.brandfetch.io/v2/search/${encodeURIComponent(name.trim())}?c=${encodeURIComponent(clientId)}`)
      if (res.ok) {
        const matches = await res.json() as BrandSearchMatch[]
        setLogoMatches(Array.isArray(matches) ? matches.filter(match => match.name && match.domain) : [])
      }
    } catch { /* optional */ }
    finally { setResolvingLogo(false); setLogoSearchComplete(true) }
  }

  const chooseLogo = (brand: BrandSearchMatch) => {
    const clientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID
    if (!clientId) return
    setLogoUrl(`https://cdn.brandfetch.io/domain/${brand.domain}/w/128/h/128/icon.webp/fallback/404?c=${encodeURIComponent(clientId)}`)
    setLogoDomain(brand.domain)
    setLogoMatches([])
    setLogoSearchComplete(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !renewalDate) {
      setError('Name and renewal date are required.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const freq = cycle === 'weekly' ? 'weekly' : cycle === 'yearly' ? 'yearly' : 'monthly'
      await createReminder({
        name: name.trim(),
        category: 'subscription',
        notes: notes || undefined,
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
        notification_preferences: prefsMatrixToPayload(prefsMatrix),
      })
      router.push('/subscriptions')
      router.refresh()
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
        <p className="text-sm text-on-surface-variant mb-8">Type the service name, then choose the matching brand for its logo.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <div role="alert" className="p-3 rounded-lg bg-error-container border border-error text-on-error-container text-sm">{error}</div>}

          <section className="m3-card grid gap-5 p-5">
            <h3 className="text-sm uppercase tracking-wide font-medium text-on-surface-variant">Service</h3>

            <div>
              <label htmlFor="subscription-name" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Name *</label>
              <input
                id="subscription-name"
                type="text"
                required
                value={name}
                onChange={e => { setName(e.target.value); setLogoMatches([]); setLogoSearchComplete(false); setLogoUrl(''); setLogoDomain('') }}
                onBlur={resolveLogo}
                placeholder="Service name"
                className="m3-field w-full rounded-lg px-4 py-3 text-on-surface placeholder:text-on-surface-variant placeholder:opacity-70"
              />
              {resolvingLogo && <p className="text-xs text-on-surface-variant mt-1">Fetching logo…</p>}
              {!resolvingLogo && logoSearchComplete && logoMatches.length === 0 && (
                <p className="text-xs text-on-surface-variant mt-1">
                  {process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID ? 'No matching brands found. Check the name and try again.' : 'Brand search is not configured yet.'}
                </p>
              )}
              {logoMatches.map(match => (
                <button key={match.domain} type="button" onClick={() => chooseLogo(match)}
                  className="w-full flex items-center gap-3 mt-2 p-3 bg-surface-container-lowest rounded-lg text-start hover:bg-surface-container-high">
                  <img src={match.icon} alt="" className="w-10 h-10 rounded-lg object-contain" />
                  <span><span className="block text-sm">{match.name}</span><span className="block text-xs text-on-surface-variant">{match.domain}</span></span>
                </button>
              ))}
              {logoUrl && !resolvingLogo && (
                <div className="flex items-center gap-3 mt-3 p-3 bg-surface-container-lowest rounded-lg">
                  <ResilientBrandImage name={name} src={logoUrl} />
                  <span className="text-xs text-on-surface-variant">Logo preview</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="subscription-renewal" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Renewal date *</label>
              <input id="subscription-renewal" type="date" required value={renewalDate} onChange={e => setRenewalDate(e.target.value)}
                className="m3-field w-full rounded-lg px-4 py-3 text-on-surface" />
            </div>

            <div className="m3-subscription-billing-grid">
              <div>
                <label htmlFor="subscription-amount" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Amount</label>
                <input id="subscription-amount" type="number" step="0.01" value={billingAmount} onChange={e => setBillingAmount(e.target.value)}
                  className="m3-field w-full rounded-lg px-4 py-3 text-on-surface" />
              </div>
              <div>
                <label htmlFor="subscription-currency" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Currency</label>
                <select id="subscription-currency" value={billingCurrency} onChange={e => setBillingCurrency(e.target.value)}
                  className="m3-field w-full rounded-lg px-4 py-3 text-on-surface">
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div className="m3-subscription-cycle">
                <label htmlFor="subscription-cycle" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Cycle</label>
                <select id="subscription-cycle" value={cycle} onChange={e => setCycle(e.target.value as 'weekly' | 'monthly' | 'yearly')}
                  className="m3-field w-full rounded-lg px-4 py-3 text-on-surface">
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
                  <input type="number" min="1" value={endsValue} onChange={e => setEndsValue(e.target.value)} placeholder="Number of renewals" aria-label="Number of renewals"
                    className="m3-field w-full rounded-lg px-3 py-3 text-sm" />
                )}
                {ends === 'on_date' && (
                  <input type="date" value={endsValue} onChange={e => setEndsValue(e.target.value)} aria-label="Subscription end date"
                    className="m3-field w-full rounded-lg px-3 py-3 text-sm" />
                )}
              </div>
            </div>

            <div>
              <label htmlFor="subscription-notes" className="block text-sm uppercase tracking-wide font-medium text-on-surface-variant mb-2">Notes</label>
              <textarea id="subscription-notes" value={notes} onChange={e => setNotes(e.target.value)} rows={2}
                className="m3-field w-full resize-none rounded-lg px-4 py-3 text-on-surface" />
            </div>
          </section>

          <section className="m3-card grid gap-5 p-5">
            <h3 className="text-sm uppercase tracking-wide font-medium text-on-surface-variant">Notification preferences</h3>
            <NotificationPrefsForm matrix={prefsMatrix} onChange={setPrefsMatrix} />
          </section>

          <button type="submit" disabled={loading}
            className="m3-button w-full disabled:opacity-50">
            {loading ? 'Saving...' : 'Add Subscription'}
          </button>
        </form>
      </div>
    </AppShell>
  )
}
