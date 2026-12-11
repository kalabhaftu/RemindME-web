'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { Search as SearchIcon, User, RefreshCw, CheckSquare, Gift, ArrowUpRight } from '@/components/ui/MaterialIcons'
import { format } from 'date-fns'
import { AppShell } from '@/components/AppShell'
import { M3TextField } from '@/components/ui/M3TextField'
import { getEditHref } from '@/lib/edit-links'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { M3Button } from '@/components/ui/Button'
import { M3List, M3ListItemLink } from '@/components/ui/List'
import { M3WavyProgressIndicator } from '@/components/ui/ProgressIndicator'

type SearchResult = {
  id: string
  name: string
  category: ReminderItemWithDetails['category']
  notes: string | null
  created_at: string
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const searchStatus = !loading && query.trim() && !error
    ? results.length === 0
      ? `No reminders found for ${query}.`
      : `${results.length} results loaded for ${query}.`
    : ''
  const inputRef = useRef<HTMLInputElement>(null)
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

  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'person': return <User size={14} />
      case 'subscription': return <RefreshCw size={14} />
      case 'task': return <CheckSquare size={14} />
      case 'custom_holiday': return <Gift size={14} />
      default: return null
    }
  }

  const categoryColor = (cat: string) => {
    switch (cat) {
      case 'person': return 'text-primary'
      case 'subscription': return 'text-secondary'
      case 'task': return 'text-tertiary'
      case 'custom_holiday': return 'text-primary'
      default: return 'text-on-surface-variant'
    }
  }

  return (
    <AppShell title="Search">
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <header>
          <h1 className="m3-page-title">Search</h1>
          <p className="m3-page-description">Find reminders by name or notes.</p>
        </header>
        <div className="relative">
          <M3TextField
            inputRef={inputRef}
            id="reminder-search"
            label="Search reminders, notes, and people"
            type="search"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Search reminders, notes, people..."
            leadingIcon={<SearchIcon size={19} className="text-on-surface-variant" />}
            wrapperClassName="gap-2"
            controlClassName="placeholder:text-on-surface-variant"
          />
        </div>

        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {searchStatus}
        </div>

        <div className="grid gap-2">
        {loading && (
          <div className="m3-loading-state" role="status">
            <M3WavyProgressIndicator label="Searching reminders" />
            <span>Searching reminders…</span>
          </div>
        )}

        {!loading && query.trim() && results.length === 0 && (
          error ? (
            <div className="m3-card m3-empty-state">
              <p role="alert">{error}</p>
              <M3Button variant="tonal" onClick={() => doSearch(query)}>
                Try again
              </M3Button>
            </div>
          ) : (
          <div className="m3-card m3-empty-state">
            <SearchIcon size={28} aria-hidden="true" />
          <h2 className="m3-type-title-large-emphasized">No matching reminders</h2>
            <p>No results for “{query}”. Try a shorter name or a word from the notes.</p>
          </div>
          )
        )}

        </div>

        {!loading && results.length > 0 && (
          <M3List className="grid gap-2" aria-label="Search results">
            {results.map((item) => (
              <M3ListItemLink
                key={item.id}
                href={getEditHref(item as ReminderItemWithDetails)}
                variant="card"
                className="m3-card m3-interactive-card flex min-w-0 items-center gap-3 p-4"
              >
              <span className={`grid h-11 w-11 flex-none place-items-center rounded-2xl bg-surface-container-high ${categoryColor(item.category)}`} aria-hidden="true">{categoryIcon(item.category)}</span>
              <div className="flex-1 min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="m3-type-title-medium-emphasized truncate text-on-surface">{item.name}</span>
                  <span className="m3-chip capitalize">{item.category.replace('_', ' ')}</span>
                </div>
                {item.notes && (
                  <p className="m3-type-body-medium mt-1 truncate text-on-surface-variant">{item.notes}</p>
                )}
              </div>
              <time className="hidden shrink-0 text-xs text-on-surface-variant sm:block">
                {format(new Date(item.created_at), 'MMM d')}
              </time>
              <ArrowUpRight size={18} className="shrink-0 text-on-surface-variant" aria-hidden="true" />
              </M3ListItemLink>
            ))}
          </M3List>
        )}
      </div>
    </AppShell>
  )
}
