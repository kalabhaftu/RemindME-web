'use client'

import { useMemo, useState } from 'react'
import { format, parseISO, differenceInDays, startOfDay } from 'date-fns'
import { CreditCard, Search } from '@/components/ui/MaterialIcons'
import Link from 'next/link'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { M3List, M3ListItemLink } from '@/components/ui/List'
import { M3Button } from '@/components/ui/Button'

function daysUntilRenewal(dateStr: string, now: Date): number {
  const today = startOfDay(now)
  const renewal = parseISO(dateStr)
  let next = renewal
  while (next < today) {
    next = new Date(next.getFullYear(), next.getMonth() + 1, next.getDate())
  }
  return differenceInDays(next, today)
}

function RenewalStatus({ days }: { days: number | null }) {
  if (days === null) return <span className="text-on-surface-variant">No date</span>
  const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`
  return <span className="m3-chip">{label}</span>
}

export function SubscriptionsTable({ items, now }: { items: ReminderItemWithDetails[]; now: Date }) {
  const [search, setSearch] = useState('')
  const subscriptions = useMemo(() => items.filter((item) => item.category === 'subscription'), [items])
  const rows = useMemo(() => {
    return subscriptions
      .filter((item) => !search.trim() || item.name.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => {
        const dateA = a.subscription_details?.renewal_date
        const dateB = b.subscription_details?.renewal_date
        if (!dateA || !dateB) return 0
        return daysUntilRenewal(dateA, now) - daysUntilRenewal(dateB, now)
      })
  }, [subscriptions, search, now])

  if (subscriptions.length === 0) {
    return (
      <section className="m3-card m3-empty-state" aria-labelledby="subscriptions-empty-title">
        <CreditCard size={32} strokeWidth={1.8} aria-hidden="true" />
        <h2 id="subscriptions-empty-title" className="m3-type-title-large-emphasized">No subscriptions yet</h2>
        <p>Track renewal dates, billing cycles, and notification preferences for the services you use.</p>
      </section>
    )
  }

  return (
    <section className="space-y-5" aria-label="Subscriptions list">
      <label className="m3-card grid max-w-xl gap-1.5 p-4 m3-type-label-large text-on-surface-variant">
        <span>Search subscriptions</span>
        <span className="relative block">
          <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-on-surface-variant" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Service name"
            className="m3-field w-full ps-10 pe-3"
          />
        </span>
      </label>

      {rows.length === 0 ? (
        <div className="m3-card m3-empty-state" role="status">
          <Search size={28} strokeWidth={1.8} aria-hidden="true" />
          <h2 className="m3-type-title-large-emphasized">No matching subscriptions</h2>
          <p>Try another service name.</p>
          <M3Button type="button" variant="tonal" onClick={() => setSearch('')}>Clear search</M3Button>
        </div>
      ) : (
        <>
          <p className="m3-type-body-medium text-on-surface-variant" aria-live="polite">
            {rows.length} {rows.length === 1 ? 'subscription' : 'subscriptions'}
          </p>

          <div className="m3-card hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-start">
              <caption className="sr-only">Subscription renewals and billing amounts</caption>
              <thead className="bg-surface-container">
                <tr className="border-b border-outline-variant m3-type-label-medium-emphasized text-on-surface-variant">
                  <th scope="col" className="px-4 py-3">Service</th>
                  <th scope="col" className="px-4 py-3">Renewal date</th>
                  <th scope="col" className="px-4 py-3">Amount</th>
                  <th scope="col" className="px-4 py-3">Days left</th>
                  <th scope="col" className="px-4 py-3">Billing cycle</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const subscription = item.subscription_details
                  const days = subscription?.renewal_date ? daysUntilRenewal(subscription.renewal_date, now) : null
                  const amount = subscription?.billing_amount
                  return (
                    <tr key={item.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-high">
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href={`/subscriptions/${item.id}`} className="flex min-w-44 items-center gap-3 rounded-md text-primary hover:underline">
                          <ResilientBrandImage name={item.name} src={subscription?.logo_url} brandDomain={subscription?.logo_domain} size="sm" />
                          <span>{item.name}</span>
                        </Link>
                      </th>
                      <td className="m3-type-body-medium px-4 py-3 text-on-surface-variant">
                        {subscription?.renewal_date ? format(parseISO(subscription.renewal_date), 'MMM d, yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {amount != null ? `${subscription?.billing_currency ?? 'USD'} ${amount}` : '—'}
                      </td>
                      <td className="px-4 py-3"><RenewalStatus days={days} /></td>
                      <td className="px-4 py-3 capitalize text-on-surface-variant">{subscription?.cycle ?? 'monthly'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <M3List className="grid gap-3 md:hidden" aria-label="Subscriptions">
            {rows.map((item) => {
              const subscription = item.subscription_details
              const days = subscription?.renewal_date ? daysUntilRenewal(subscription.renewal_date, now) : null
              const amount = subscription?.billing_amount
              return (
                <M3ListItemLink key={item.id} href={`/subscriptions/${item.id}`} variant="card" className="m3-card m3-interactive-card block space-y-3 p-4 no-underline">
                    <span className="flex items-center gap-3">
                      <ResilientBrandImage name={item.name} src={subscription?.logo_url} brandDomain={subscription?.logo_domain} size="md" />
                      <span className="m3-type-title-medium-emphasized min-w-0 flex-1 truncate text-on-surface">{item.name}</span>
                      <RenewalStatus days={days} />
                    </span>
                    <span className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-3 text-sm">
                      <span>
                        <span className="m3-type-label-medium block text-on-surface-variant">Amount</span>
                        <span className="m3-type-body-medium-emphasized mt-1 block tabular-nums text-on-surface">
                          {amount != null ? `${subscription?.billing_currency ?? 'USD'} ${amount}` : 'Not set'}
                        </span>
                      </span>
                      <span>
                        <span className="m3-type-label-medium block text-on-surface-variant">Renewal</span>
                        <span className="m3-type-body-medium-emphasized mt-1 block text-on-surface">
                          {subscription?.renewal_date ? format(parseISO(subscription.renewal_date), 'MMM d, yyyy') : 'Not set'}
                        </span>
                      </span>
                      <span className="col-span-2 text-xs capitalize text-on-surface-variant">{subscription?.cycle ?? 'monthly'} billing</span>
                    </span>
                </M3ListItemLink>
              )
            })}
          </M3List>
        </>
      )}
    </section>
  )
}
