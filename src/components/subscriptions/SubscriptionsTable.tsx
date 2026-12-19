'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO, differenceInDays, startOfDay } from 'date-fns'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import Link from 'next/link'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { Button, Card, List, ListItem, Search } from 'material/react'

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
  return <span className="m3-type-label-large text-on-surface-variant">{label}</span>
}

export function SubscriptionsTable({ items, now }: { items: ReminderItemWithDetails[]; now: Date }) {
  const router = useRouter()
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
      <Card variant="filled" fullWidth>
        <section className="m3-empty-state" aria-labelledby="subscriptions-empty-title">
          <MaterialSymbol name="credit_card" size={32} aria-hidden="true" />
          <h2 id="subscriptions-empty-title" className="m3-type-title-large-emphasized">No subscriptions yet</h2>
          <p>Track renewal dates, billing cycles, and notification preferences for the services you use.</p>
        </section>
      </Card>
    )
  }

  return (
    <section className="space-y-5" aria-label="Subscriptions list">
      <div className="max-w-xl">
        <Search
          id="subscriptions-search"
          ariaLabel="Search subscriptions"
          fullWidth
          noExpandOnFocus
          value={search}
          onInput={(event) => setSearch(event.detail.value)}
          placeholder="Search subscriptions"
        />
      </div>

      {rows.length === 0 ? (
        <Card variant="filled" fullWidth>
          <div className="m3-empty-state" role="status">
            <MaterialSymbol name="search" size={28} aria-hidden="true" />
            <h2 className="m3-type-title-large-emphasized">No matching subscriptions</h2>
            <p>Try another service name.</p>
            <Button type="button" variant="tonal" onClick={() => setSearch('')}>Clear search</Button>
          </div>
        </Card>
      ) : (
        <>
          <p className="m3-type-body-medium text-on-surface-variant" aria-live="polite">
            {rows.length} {rows.length === 1 ? 'subscription' : 'subscriptions'}
          </p>

          <Card variant="outlined" fullWidth className="!hidden md:!block overflow-hidden">
            <div className="-m-4 overflow-x-auto">
              <table className="w-full border-collapse text-start">
                <caption className="sr-only">Subscription renewals and billing amounts</caption>
                <thead className="bg-surface-container">
                  <tr className="border-b border-outline-variant m3-type-label-medium-emphasized text-on-surface-variant">
                    <th scope="col" className="px-4 py-3 text-left">Service</th>
                    <th scope="col" className="px-4 py-3 text-left">Renewal date</th>
                    <th scope="col" className="px-4 py-3 text-left">Amount</th>
                    <th scope="col" className="px-4 py-3 text-left">Days left</th>
                    <th scope="col" className="px-4 py-3 text-left">Billing cycle</th>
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
          </Card>

          <List className="grid gap-3 md:hidden" aria-label="Subscriptions">
            {rows.map((item) => {
              const subscription = item.subscription_details
              const days = subscription?.renewal_date ? daysUntilRenewal(subscription.renewal_date, now) : null
              const amount = subscription?.billing_amount
              const daysLabel = days === null ? 'No date' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`
              const renewalLabel = subscription?.renewal_date ? format(parseISO(subscription.renewal_date), 'MMM d, yyyy') : 'Not set'
              const amountLabel = amount != null ? `${subscription?.billing_currency ?? 'USD'} ${amount}` : 'Not set'
              return (
                <ListItem
                  key={item.id}
                  kind="button"
                  headline={item.name}
                  supportingText={`${amountLabel} · ${renewalLabel} · ${subscription?.cycle ?? 'monthly'} billing`}
                  trailingText={daysLabel}
                  leadingImage={subscription?.logo_url || undefined}
                  onClick={() => router.push(`/subscriptions/${item.id}`)}
                />
              )
            })}
          </List>
        </>
      )}
    </section>
  )
}
