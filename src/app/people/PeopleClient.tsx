'use client'

import { useEffect, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { AppShell, AddButton } from '@/components/AppShell'
import { PeopleTable } from '@/components/people/PeopleTable'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { useRouter } from 'next/navigation'

export function PeopleClient({ initialItems }: { initialItems: ReminderItemWithDetails[] }) {
  const router = useRouter()
  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])

  useEffect(() => {
    const channel = supabase
      .channel('people_reminders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reminder_items' }, () => {
        router.refresh()
      })
      .subscribe()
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
      <PeopleTable items={people} />
    </AppShell>
  )
}
