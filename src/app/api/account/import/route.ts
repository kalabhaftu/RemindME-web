import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getAuthenticatedUser } from '@/lib/auth-helper'
import { restoreBackupReminders } from '@/lib/account-import'

const accountSettingsSchema = z.object({
  timezone: z.string().min(1).max(128),
  nudge_delay_hours: z.number().int().min(1).max(72),
  default_channels: z.object({
    email: z.boolean(),
    push: z.boolean(),
    telegram: z.boolean(),
    in_app: z.boolean(),
  }),
  default_lead_time: z.enum(['at_time', 'morning_of', 'noon_of', 'evening_of', 'custom']),
  default_custom_time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
})

const importSchema = z.object({
  format: z.literal('remindme-export').optional(),
  version: z.number().int().min(1).max(1).optional(),
  reminders: z.array(z.record(z.string(), z.unknown())).max(5000),
  settings: accountSettingsSchema.nullable().optional(),
  restoreSettings: z.boolean().optional(),
})

export async function POST(request: Request) {
  try {
    const { user, supabase } = await getAuthenticatedUser(request)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const raw = await request.json()
    const parsed = importSchema.safeParse(raw)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid RemindME JSON export' }, { status: 400 })

    const { settings, reminders, restoreSettings } = parsed.data
    if (restoreSettings && settings) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: settings.timezone })
      } catch {
        return NextResponse.json({ error: 'The backup contains an invalid timezone' }, { status: 400 })
      }
    }

    const { data: existing, error: existingError } = await supabase
      .from('reminder_items')
      .select('id, name, category')
      .eq('user_id', user.id)
    if (existingError) return NextResponse.json({ error: existingError.message }, { status: 500 })

    if (restoreSettings && settings) {
      const { error: settingsError } = await supabase.from('user_settings').upsert({
        user_id: user.id,
        timezone: settings.timezone,
        nudge_delay_hours: settings.nudge_delay_hours,
        default_channels: settings.default_channels,
        default_lead_time: settings.default_lead_time,
        default_custom_time: settings.default_custom_time,
      })
      if (settingsError) return NextResponse.json({ error: 'Account settings could not be restored' }, { status: 500 })
    }

    const result = await restoreBackupReminders(supabase, user.id, reminders, existing ?? [])
    return NextResponse.json({ ...result, settingsRestored: Boolean(restoreSettings && settings) })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Import failed' }, { status: 500 })
  }
}
