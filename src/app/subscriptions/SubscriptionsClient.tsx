'use client'

import { useEffect, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import { AppShell, AddButton } from '@/components/AppShell'
import { SubscriptionsTable } from '@/components/subscriptions/SubscriptionsTable'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { useLocalDayClock } from '@/lib/use-local-day-clock'
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return'
import { listenForReminderDataChanges } from '@/lib/reminder-realtime'

export function SubscriptionsClient({ initialItems, initialNow }: { initialItems: ReminderItemWithDetails[]; initialNow: string }) {
  const router = useRouter()
  useRefreshOnReturn(() => router.refresh())
  const now = useLocalDayClock(initialNow)
  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])

  useEffect(() => {
    const ch = listenForReminderDataChanges(supabase.channel('subs'), () => router.refresh())
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') router.refresh()
      })
    return () => { supabase.removeChannel(ch) }
  }, [router, supabase])

  return (
    <AppShell title="Subscriptions" action={<AddButton href="/subscriptions/new" label="Add" />}>
      <h1 className="sr-only">Subscriptions</h1>
      <SubscriptionsTable items={initialItems} now={now} />
    </AppShell>
  )
}
