import type { RealtimeChannel } from '@supabase/supabase-js'

/** Tables joined by getReminders() and used by reminder views. */
export const REMINDER_DATA_TABLES = [
  'reminder_items',
  'person_details',
  'subscription_details',
  'task_details',
  'holiday_details',
  'recurrence_rules',
  'notification_preferences',
  'escalation_state',
] as const

/** Attach the complete reminder data dependency set to a route's channel. */
export function listenForReminderDataChanges(
  channel: RealtimeChannel,
  onChange: () => void,
) {
  for (const table of REMINDER_DATA_TABLES) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, onChange)
  }
  return channel
}
