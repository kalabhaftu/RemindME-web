'use client'

import Link from 'next/link'
import { M3SelectField } from '@/components/ui/M3SelectField'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { format, parseISO } from 'date-fns'
import { Gift, Check, XCircle } from '@/components/ui/MaterialIcons'
import { AppShell, AddButton } from '@/components/AppShell'
import { createReminder, deleteReminder } from '@/app/actions/reminders'
import { useRouter } from 'next/navigation'
import { M3WavyProgressIndicator } from '@/components/ui/ProgressIndicator'
import { M3Button, M3IconButton } from '@/components/ui/Button'

type NagerHoliday = {
  date: string
  localName: string
  name: string
  countryCode: string
  fixed: boolean
  global: boolean
  types: string[]
}

type Country = { countryCode: string; name: string }

type SubscribedHoliday = {
  id: string
  name: string
  holiday_key: string
  country_code: string
  holiday_date: string
}

type HolidayDetailRow = {
  holiday_key: string | null
  country_code: string | null
  holiday_date: string | null
}
type HolidayReminderRow = {
  id: string
  name: string
  holiday_details: HolidayDetailRow | HolidayDetailRow[] | null
}

function holidayKey(h: NagerHoliday) {
  return `${h.countryCode}-${h.date}-${h.name}`
}

export default function HolidaysPage() {
  const router = useRouter()
  const [countries, setCountries] = useState<Country[]>([])
  const [country, setCountry] = useState('US')
  const [holidays, setHolidays] = useState<NagerHoliday[]>([])
  const [subscribed, setSubscribed] = useState<SubscribedHoliday[]>([])
  const [loadingSubscribed, setLoadingSubscribed] = useState(true)
  const [loadingHolidays, setLoadingHolidays] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)
  const [holidayError, setHolidayError] = useState('')
  const [subscribedError, setSubscribedError] = useState('')
  const [actionError, setActionError] = useState('')

  const supabase = useMemo(() => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), [])

  const loadSubscribed = useCallback(async () => {
    setLoadingSubscribed(true)
    setSubscribedError('')
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!user) throw new Error('Sign in to load your holiday reminders.')

      const { data, error } = await supabase
        .from('reminder_items')
        .select('id, name, holiday_details(country_code, holiday_key, holiday_date)')
        .eq('user_id', user.id)
        .eq('category', 'custom_holiday')
      if (error) throw error

      const rows = data as unknown as HolidayReminderRow[]
      setSubscribed(
        (rows ?? [])
          .map((r): SubscribedHoliday | null => {
            const hd = Array.isArray(r.holiday_details) ? r.holiday_details[0] : r.holiday_details
            if (!hd?.holiday_key || !hd.country_code || !hd.holiday_date) return null
            return {
              id: r.id,
              name: r.name,
              holiday_key: hd.holiday_key,
              country_code: hd.country_code,
              holiday_date: hd.holiday_date,
            }
          })
          .filter((row): row is SubscribedHoliday => row !== null)
      )
    } catch {
      setSubscribedError('Your saved holiday reminders could not be loaded. Check your connection and try again.')
    } finally {
      setLoadingSubscribed(false)
    }
  }, [supabase])

  const loadHolidays = useCallback(async (code: string) => {
    setLoadingHolidays(true)
    setHolidayError('')
    try {
      const year = new Date().getFullYear()
      const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`)
      if (!res.ok) throw new Error('Public holidays could not be loaded. Try again in a moment.')
      const data = await res.json()
      setHolidays(data)
    } catch (error) {
      setHolidays([])
      setHolidayError(error instanceof Error ? error.message : 'Public holidays could not be loaded.')
    }
    finally { setLoadingHolidays(false) }
  }, [])

  useEffect(() => {
    fetch('https://date.nager.at/api/v3/AvailableCountries')
      .then(r => r.json())
      .then((data: Country[]) => {
        setCountries(data.sort((a, b) => a.name.localeCompare(b.name)))
      })
      .catch(() => setHolidayError('Country choices could not be loaded. Check your connection and try again.'))
    // This client query hydrates the authenticated user's existing holiday reminders.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronize reminder state when the page mounts.
    loadSubscribed()
  }, [loadSubscribed])

  useEffect(() => {
    // Country selection is the trigger for this external fetch and loading-state transition.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- This effect synchronizes fetch state with the selected country.
    if (country) loadHolidays(country)
  }, [country, loadHolidays])

  const isSubscribed = (key: string) => subscribed.some(s => s.holiday_key === key)

  const toggleHoliday = async (h: NagerHoliday) => {
    const key = holidayKey(h)
    setToggling(key)
    setActionError('')
    try {
      if (isSubscribed(key)) {
        const sub = subscribed.find(s => s.holiday_key === key)
        if (sub) {
          await deleteReminder(sub.id)
          setSubscribed(prev => prev.filter(s => s.holiday_key !== key))
        }
      } else {
        await createReminder({
          name: h.localName || h.name,
          category: 'custom_holiday',
          holiday_details: {
            country_code: h.countryCode,
            holiday_key: key,
            holiday_date: h.date,
            is_custom: false,
          },
          recurrence_rules: { frequency: 'yearly', interval_count: 1, ends: 'never' },
          notification_preferences: [
            { channel: 'in_app', enabled: true, lead_time: 'at_time' },
            { channel: 'push', enabled: true, lead_time: 'at_time' },
          ],
        })
        await loadSubscribed()
      }
      router.refresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'This holiday reminder could not be updated.')
    } finally {
      setToggling(null)
    }
  }

  const subscribedKeys = new Set(subscribed.map(s => s.holiday_key))

  return (
    <AppShell title="Holidays" action={<AddButton href="/holidays/new" label="Custom" />}>
      <div className="m3-page-stack">
        <header>
          <h1 className="m3-page-title">Holidays</h1>
          <p className="m3-page-description">Choose public holidays to add them to your reminders, or create a custom event.</p>
        </header>

      {loadingSubscribed ? (
        <div className="m3-loading-state" role="status">Loading saved holiday reminders…</div>
      ) : subscribedError ? (
        <section className="m3-card m3-empty-state" role="alert">
          <p>{subscribedError}</p>
          <M3Button type="button" variant="outlined" onClick={() => void loadSubscribed()}>Try again</M3Button>
        </section>
      ) : subscribed.length > 0 && (
        <section className="grid gap-3" aria-labelledby="active-holidays-heading">
          <h2 id="active-holidays-heading" className="m3-section-title">
            Active reminders ({subscribed.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {subscribed.map(s => (
              <div key={s.id} className="inline-flex max-w-full flex-wrap items-center gap-1">
                <span className="m3-type-label-large m3-chip inline-flex max-w-full items-center gap-2 rounded-full bg-primary-container px-3 py-2 text-on-primary-container">
                  <Gift size={15} aria-hidden="true" />
                  <span className="truncate">{s.name}</span>
                  <span className="m3-type-label-medium shrink-0 opacity-80">
                    {format(parseISO(s.holiday_date), 'MMM d')}
                  </span>
                </span>
                <Link
                  href={`/holidays/${s.id}/edit`}
                  aria-label={`Edit ${s.name} holiday reminder`}
                  className="m3-button m3-button-text shrink-0"
                  data-size="xs"
                >
                  Edit
                </Link>
                <M3IconButton
                  aria-label={`Remove ${s.name} holiday reminder`}
                  size="xs"
                  onClick={async () => {
                    setToggling(s.holiday_key)
                    setActionError('')
                    try {
                      await deleteReminder(s.id)
                      setSubscribed(prev => prev.filter(x => x.id !== s.id))
                      router.refresh()
                    } catch (error) {
                      setActionError(error instanceof Error ? error.message : 'This holiday reminder could not be removed.')
                    } finally { setToggling(null) }
                  }}
                  disabled={toggling === s.holiday_key}
                  className="shrink-0"
                >
                  <XCircle size={17} aria-hidden="true" />
                </M3IconButton>
              </div>
            ))}
          </div>
        </section>
      )}

      <label htmlFor="holiday-country" className="grid w-full max-w-sm gap-2 m3-type-label-large text-on-surface-variant">
        <span>Country</span>
        <M3SelectField
          id="holiday-country"
          value={country}
          onChange={e => setCountry(e.target.value)}
        >
          {countries.map(c => (
            <option key={c.countryCode} value={c.countryCode}>{c.name}</option>
          ))}
        </M3SelectField>
      </label>

      {actionError && <p className="m3-form-error" role="alert">{actionError}</p>}

      {loadingHolidays ? (
        <div className="m3-loading-state" role="status" aria-live="polite">
          <M3WavyProgressIndicator label="Loading holidays" />
          <span>Loading holidays…</span>
        </div>
      ) : holidayError ? (
        <section className="m3-card m3-empty-state" role="alert">
          <p>{holidayError}</p>
          <M3Button type="button" variant="outlined" onClick={() => country && loadHolidays(country)}>Try again</M3Button>
        </section>
      ) : (
        <div className="grid gap-2">
          {Array.from(new Map(holidays.map(h => [holidayKey(h), h])).values()).map(h => {
            const key = holidayKey(h)
            const active = subscribedKeys.has(key)
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleHoliday(h)}
                disabled={toggling === key}
                aria-pressed={active}
                aria-label={`${h.localName || h.name} reminder`}
                className="m3-selectable-card m3-interactive-card flex w-full items-center justify-between gap-4 p-4 text-start transition-colors"
                data-selected={active}
              >
                <span className="min-w-0">
                  <span className="m3-selectable-card-title m3-type-title-medium-emphasized block truncate">{h.localName || h.name}</span>
                  <span className="m3-selectable-card-supporting m3-type-body-medium mt-1 block">
                    {format(parseISO(h.date), 'EEEE, MMMM d, yyyy')}
                  </span>
                </span>
                <span className="m3-selectable-card-check grid h-8 w-8 shrink-0 place-items-center rounded-full" aria-hidden="true">
                  <Check size={17} />
                </span>
              </button>
            )
          })}
          {holidays.length === 0 && <div className="m3-card"><p className="p-5 text-on-surface-variant">No public holidays found for this country and year.</p></div>}
        </div>
      )}
      </div>
    </AppShell>
  )
}
