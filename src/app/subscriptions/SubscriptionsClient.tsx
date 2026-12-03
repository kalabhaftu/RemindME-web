'use client'

import { useEffect, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import { AppShell, AddButton } from '@/components/AppShell'
import { SubscriptionsTable } from '@/components/subscriptions/SubscriptionsTable'
import { ReminderItemWithDetails } from '@/app/actions/reminders'

export function SubscriptionsClient({ initialItems }: { initialItems: ReminderItemWithDetails[] }) {
  const router = useRouter()
  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])

  useEffect(() => {
    const ch = supabase.channel('subs').on('postgres_changes', { event: '*', schema: 'public', table: 'reminder_items' }, () => router.refresh()).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [router, supabase])

  return (
    <AppShell title="Subscriptions" action={<AddButton href="/subscriptions/new" label="Add" />}>
      <h1 className="m3-page-title">Subscriptions</h1>
      <p className="m3-page-description">Keep renewal dates, billing cycles, and per-service notification preferences in view.</p>
      <SubscriptionsTable items={initialItems} />
    </AppShell>
  )
}
