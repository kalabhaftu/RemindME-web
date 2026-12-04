'use client'

import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Search, Users } from 'lucide-react'
import Link from 'next/link'
import { ReminderItemWithDetails } from '@/app/actions/reminders'
import { getAge, getDaysUntilBirthday, getZodiacSign } from '@/utils/computed'
import { GENDER_LABELS, GENDER_OPTIONS, RELATIONSHIP_LABELS, ZODIAC_META, SortOption } from '@/lib/constants'
import { ResilientBrandImage } from '@/components/ui/ResilientBrandImage'
import { M3List } from '@/components/ui/List'

type PersonRow = {
  id: string
  name: string
  birthdate: string
  gender: string
  relationship: string
  age: number
  zodiac: string
  daysToBirthday: number
  createdAt: string
  avatarUrl: string
}

function toPersonRows(items: ReminderItemWithDetails[]): PersonRow[] {
  return items
    .filter((item) => item.category === 'person')
    .map((item) => {
      const person = item.person_details
      const birthdate = person?.birthdate
      return {
        id: item.id,
        name: item.name,
        birthdate: birthdate ?? '',
        gender: person?.gender ?? 'unspecified',
        relationship: person?.relationship ?? 'other',
        age: birthdate ? getAge(birthdate) : 0,
        zodiac: birthdate ? getZodiacSign(birthdate) : 'Unknown',
        daysToBirthday: birthdate ? getDaysUntilBirthday(birthdate) : 9999,
        createdAt: item.created_at,
        avatarUrl: person?.avatar_url ?? '',
      }
    })
}

function sortRows(rows: PersonRow[], sort: SortOption): PersonRow[] {
  const sorted = [...rows]
  switch (sort) {
    case 'days_asc': return sorted.sort((a, b) => a.daysToBirthday - b.daysToBirthday)
    case 'name_asc': return sorted.sort((a, b) => a.name.localeCompare(b.name))
    case 'age_desc': return sorted.sort((a, b) => b.age - a.age)
    case 'relationship': return sorted.sort((a, b) => a.relationship.localeCompare(b.relationship))
    case 'recent': return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    default: return sorted
  }
}

const SORT_OPTIONS: [SortOption, string][] = [
  ['days_asc', 'Closest birthday'],
  ['name_asc', 'Name, A to Z'],
  ['age_desc', 'Age, oldest first'],
  ['relationship', 'Relationship'],
  ['recent', 'Recently added'],
]

function BirthdayLabel({ row }: { row: PersonRow }) {
  if (!row.birthdate) return <span className="text-on-surface-variant">Birthday not set</span>
  const days = row.daysToBirthday
  const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`
  return <span className="m3-chip" aria-label={`Next birthday ${label}`}>{label}</span>
}

export function PeopleTable({ items }: { items: ReminderItemWithDetails[] }) {
  const [sort, setSort] = useState<SortOption>('days_asc')
  const [search, setSearch] = useState('')
  const [filterRelationship, setFilterRelationship] = useState('all')
  const [filterGender, setFilterGender] = useState('all')

  const sourceRows = useMemo(() => toPersonRows(items), [items])
  const rows = useMemo(() => {
    let data = sourceRows
    const query = search.trim().toLowerCase()
    if (query) data = data.filter((row) => row.name.toLowerCase().includes(query))
    if (filterRelationship !== 'all') data = data.filter((row) => row.relationship === filterRelationship)
    if (filterGender !== 'all') data = data.filter((row) => row.gender === filterGender)
    return sortRows(data, sort)
  }, [sourceRows, sort, search, filterRelationship, filterGender])

  const clearFilters = () => {
    setSearch('')
    setFilterRelationship('all')
    setFilterGender('all')
  }

  if (sourceRows.length === 0) {
    return (
      <section className="m3-card m3-empty-state" aria-labelledby="people-empty-title">
        <Users size={32} strokeWidth={1.8} aria-hidden="true" />
        <h2 id="people-empty-title">No people yet</h2>
        <p>Track birthdays, ages, and the people you care about.</p>
      </section>
    )
  }

  return (
    <section className="space-y-5" aria-label="People list">
      <div className="m3-card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(14rem,1.5fr)_minmax(12rem,1fr)_minmax(10rem,1fr)_minmax(13rem,1fr)] xl:items-end">
        <label className="grid gap-1.5 text-sm font-medium text-on-surface-variant">
          <span>Search people</span>
          <span className="relative block">
            <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-on-surface-variant" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name"
              className="m3-field w-full ps-10 pe-3"
            />
          </span>
        </label>

        <label className="grid gap-1.5 text-sm font-medium text-on-surface-variant">
          <span>Relationship</span>
          <select value={filterRelationship} onChange={(event) => setFilterRelationship(event.target.value)} className="m3-field w-full px-3">
            <option value="all">All relationships</option>
            {Object.entries(RELATIONSHIP_LABELS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm font-medium text-on-surface-variant">
          <span>Gender</span>
          <select value={filterGender} onChange={(event) => setFilterGender(event.target.value)} className="m3-field w-full px-3">
            <option value="all">All genders</option>
            {GENDER_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm font-medium text-on-surface-variant">
          <span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="m3-field w-full px-3">
            {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {rows.length === 0 ? (
        <div className="m3-card m3-empty-state" role="status">
          <Search size={28} strokeWidth={1.8} aria-hidden="true" />
          <h2>No matching people</h2>
          <p>Try a different name or clear the filters.</p>
          <button type="button" className="m3-button m3-button-tonal" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <>
          <p className="text-sm text-on-surface-variant" aria-live="polite">
            {rows.length} {rows.length === 1 ? 'person' : 'people'}
          </p>

          <div className="m3-card hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-start">
              <caption className="sr-only">People and their next birthdays</caption>
              <thead className="bg-surface-container">
                <tr className="border-b border-outline-variant text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                  <th scope="col" className="px-4 py-3">Person</th>
                  <th scope="col" className="px-4 py-3">Age</th>
                  <th scope="col" className="px-4 py-3">Gender</th>
                  <th scope="col" className="px-4 py-3">Relationship</th>
                  <th scope="col" className="px-4 py-3">Zodiac</th>
                  <th scope="col" className="px-4 py-3">Next birthday</th>
                  <th scope="col" className="px-4 py-3">Date of birth</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const gender = GENDER_LABELS[row.gender]?.label ?? 'Not specified'
                  const relationship = RELATIONSHIP_LABELS[row.relationship]?.label ?? RELATIONSHIP_LABELS.other.label
                  const zodiac = ZODIAC_META[row.zodiac]
                  return (
                    <tr key={row.id} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-high">
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href={`/people/${row.id}`} className="m3-person-link flex min-w-44 items-center gap-3 rounded-md text-primary hover:underline">
                          <ResilientBrandImage name={row.name} src={row.avatarUrl} size="sm" fallback="initials" />
                          <span>{row.name}</span>
                        </Link>
                      </th>
                      <td className="px-4 py-3 tabular-nums">{row.birthdate ? row.age : '—'}</td>
                      <td className="px-4 py-3">{gender}</td>
                      <td className="px-4 py-3">{relationship}</td>
                      <td className="px-4 py-3">
                        {zodiac ? <span className="m3-chip"><span aria-hidden="true">{zodiac.glyph}</span>{row.zodiac}</span> : '—'}
                      </td>
                      <td className="px-4 py-3"><BirthdayLabel row={row} /></td>
                      <td className="px-4 py-3 text-sm text-on-surface-variant">
                        {row.birthdate ? format(parseISO(row.birthdate), 'MMMM d, yyyy') : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <M3List className="grid gap-3 md:hidden" aria-label="People">
            {rows.map((row) => {
              const gender = GENDER_LABELS[row.gender]?.label ?? 'Not specified'
              const relationship = RELATIONSHIP_LABELS[row.relationship]?.label ?? RELATIONSHIP_LABELS.other.label
              return (
                <li key={row.id}>
                  <Link href={`/people/${row.id}`} className="m3-person-link m3-card flex min-h-24 items-center gap-4 p-4 no-underline transition-colors hover:bg-surface-container-high">
                    <ResilientBrandImage name={row.name} src={row.avatarUrl} size="md" fallback="initials" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-on-surface">{row.name}</span>
                      <span className="mt-1 block text-sm text-on-surface-variant">
                        {row.birthdate ? `${row.age} · ` : ''}{relationship} · {gender}
                      </span>
                      <span className="mt-2 block"><BirthdayLabel row={row} /></span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </M3List>
        </>
      )}
    </section>
  )
}
