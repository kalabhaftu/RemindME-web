'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { format } from 'date-fns'
import { AppShell } from '@/components/AppShell'
import { getEditHref } from '@/lib/edit-links'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button, Card, List, ListItem, LoadingIndicator, Search } from 'material/react'
import type { SearchElement } from 'material/elements'

type SearchResult = {
  id: string
  name: string
  category: ReminderItemWithDetails['category']
  notes: string | null
  created_at: string
}

export default function SearchPage() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const searchStatus = !loading && query.trim() && !error
    ? results.length === 0
      ? `No reminders found for ${query}.`
      : `${results.length} results loaded for ${query}.`
    : ''
  const inputRef = useRef<SearchElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const requestIdRef = useRef(0)

  const supabase = useRef(createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ))

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    requestIdRef.current += 1
  }, [])

  const doSearch = useCallback(async (q: string) => {
    const sanitized = q.replace(/[,.()]/g, ' ').trim()
    const requestId = ++requestIdRef.current
    if (!sanitized) {
      setResults([])
      setError(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { data: { user }, error: authError } = await supabase.current.auth.getUser()
      if (authError) throw authError
      if (!user) throw new Error('Your session is unavailable. Sign in again and retry your search.')

      const { data, error: queryError } = await supabase.current
        .from('reminder_items')
        .select('*, person_details(*), subscription_details(*), task_details(*)')
        .eq('user_id', user.id)
        .or(`name.ilike.%${sanitized}%,notes.ilike.%${sanitized}%`)
        .order('updated_at', { ascending: false })
        .limit(20)

      if (queryError) throw queryError
      if (requestId === requestIdRef.current) setResults(data ?? [])
    } catch {
      if (requestId === requestIdRef.current) {
        setResults([])
        setError('Search could not be completed. Check your connection and try again.')
      }
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }, [])

  const handleChange = (value: string) => {
    requestIdRef.current += 1
    setQuery(value)
    setError(null)
    setLoading(Boolean(value.trim()))
    if (!value.trim()) setResults([])
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(value), 200)
  }

  const categoryIconName = (cat: string) => {
    switch (cat) {
      case 'person': return 'person'
      case 'subscription': return 'autorenew'
      case 'task': return 'check_box'
      case 'custom_holiday': return 'featured_seasonal_and_gifts'
      default: return 'event'
    }
  }

  return (
    <AppShell title="Search">
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <header>
          <h1 className="sr-only">Search</h1>
        </header>
        <div className="relative">
          <Search
            ref={inputRef}
            id="reminder-search"
            ariaLabel="Search reminders, notes, and people"
            fullWidth
            noExpandOnFocus
            value={query}
            onInput={(e) => handleChange(e.detail.value)}
            placeholder="Search reminders, notes, people..."
          />
        </div>

        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {searchStatus}
        </div>

        <div className="grid gap-2">
        {loading && (
          <div className="m3-loading-state" role="status">
            <LoadingIndicator ariaLabel="Searching reminders" />
            <span>Searching reminders…</span>
          </div>
        )}

        {!loading && query.trim() && results.length === 0 && (
          error ? (
            <Card variant="filled" fullWidth>
              <div className="m3-empty-state -m-4">
                <p role="alert">{error}</p>
                <Button variant="tonal" onClick={() => doSearch(query)}>
                  Try again
                </Button>
              </div>
            </Card>
          ) : (
            <Card variant="filled" fullWidth>
              <div className="m3-empty-state -m-4">
                <MaterialSymbol name="search" size={28} ariaHidden />
                <h2 className="m3-type-title-large-emphasized">No matching reminders</h2>
                <p>No results for “{query}”. Try a shorter name or a word from the notes.</p>
              </div>
            </Card>
          )
        )}

        </div>

        {!loading && results.length > 0 && (
          <List className="grid gap-2" aria-label="Search results">
            {results.map((item) => (
              <ListItem
                key={item.id}
                kind="button"
                headline={item.name}
                overline={item.category.replace('_', ' ')}
                supportingText={item.notes ?? undefined}
                trailingText={format(new Date(item.created_at), 'MMM d')}
                leadingIcon={`<span aria-hidden="true" style="font:20px/1 'Material Symbols Rounded Variable'">${categoryIconName(item.category)}</span>`}
                trailingIcon={`<span aria-hidden="true" style="font:18px/1 'Material Symbols Rounded Variable'">arrow_outward</span>`}
                onClick={() => router.push(getEditHref(item as ReminderItemWithDetails))}
              />
            ))}
          </List>
        )}
      </div>
    </AppShell>
  )
}
