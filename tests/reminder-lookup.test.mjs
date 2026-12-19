import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveReminderLookup } from '../src/lib/reminder-lookup.ts'

test('a missing user-scoped reminder stays a not-found result', () => {
  assert.equal(resolveReminderLookup(null, null), null)
})

test('a reminder query failure is surfaced instead of becoming not-found', () => {
  assert.throws(
    () => resolveReminderLookup(null, { message: 'database unavailable' }),
    /database unavailable/,
  )
})

test('a found reminder is returned unchanged', () => {
  const reminder = { id: 'reminder-1' }
  assert.equal(resolveReminderLookup(reminder, null), reminder)
})
