'use client'

import { useEffect, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { AppShell, AddButton } from '@/components/AppShell'
import { PeopleTable } from '@/components/people/PeopleTable'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { useRouter } from 'next/navigation'
import { useLocalDayClock } from '@/lib/use-local-day-clock'
import { useRefreshOnReturn } from '@/lib/use-refresh-on-return'
import { listenForReminderDataChanges } from '@/lib/reminder-realtime'

export function PeopleClient({ initialItems, initialNow }: { initialItems: ReminderItemWithDetails[]; initialNow: string }) {
  const router = useRouter()
  useRefreshOnReturn(() => router.refresh())
  const now = useLocalDayClock(initialNow)
  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])

  useEffect(() => {
    const channel = listenForReminderDataChanges(
      supabase.channel('people_reminders'),
      () => router.refresh(),
    )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') router.refresh()
      })
    return () => { supabase.removeChannel(channel) }
  }, [router, supabase])

  const people = initialItems.filter(i => i.category === 'person')

  return (
    <AppShell
      title="People"
      action={<AddButton href="/people/new" label="Add Person" />}
    >
      <h1 className="m3-page-title">People</h1>
      <p className="m3-page-description">Keep birthdays, relationships, and the people you care about together. Sort the list by what is coming up next.</p>
      <PeopleTable items={people} now={now} />
    </AppShell>
  )
}
