import { getAuthenticatedUser } from '@/lib/auth-helper'

type SupabaseClient = Awaited<ReturnType<typeof getAuthenticatedUser>>['supabase']
type ExistingReminder = { name: string; category: string }

function first(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) return (value[0] as Record<string, unknown> | undefined) ?? null
  return value && typeof value === 'object' ? value as Record<string, unknown> : null
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

export async function restoreBackupReminders(
  supabase: SupabaseClient,
  userId: string,
  reminders: Record<string, unknown>[],
  existing: ExistingReminder[] | null,
) {
  const existingKeys = new Set((existing ?? []).map(item => `${item.category}:${item.name.trim().toLowerCase()}`))
  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (const source of reminders) {
    const name = text(source.name)
    const category = source.category
    if (!name || !['person', 'subscription', 'task', 'custom_holiday'].includes(String(category))) {
      errors.push('Skipped reminder with missing name or invalid category')
      continue
    }
    const key = `${category}:${name.toLowerCase()}`
    if (existingKeys.has(key)) {
      skipped++
      continue
    }

    const { data: item, error: itemError } = await supabase
      .from('reminder_items')
      .insert({
        user_id: userId,
        category,
        name,
        icon_key: text(source.icon_key),
        color_accent: text(source.color_accent),
        notes: text(source.notes),
      })
      .select('id')
      .single()
    if (itemError || !item) {
      errors.push(`Failed to import ${name}`)
      continue
    }

    const failures: string[] = []
    try {
      const detailTable = category === 'person' ? 'person_details'
        : category === 'subscription' ? 'subscription_details'
        : category === 'task' ? 'task_details' : 'holiday_details'
      const detail = first(source[detailTable])
      if (detail) {
        const safeDetail = { ...detail }
        delete safeDetail.reminder_item_id
        delete safeDetail.id
        const { error } = await supabase.from(detailTable).insert({ reminder_item_id: item.id, ...safeDetail })
        if (error) failures.push('details could not be restored')
      }

      const recurrence = first(source.recurrence_rules)
      if (recurrence) {
        const safeRecurrence = { ...recurrence }
        delete safeRecurrence.reminder_item_id
        delete safeRecurrence.id
        const { error } = await supabase.from('recurrence_rules').insert({ reminder_item_id: item.id, ...safeRecurrence })
        if (error) failures.push('recurrence could not be restored')
      }

      const prefs = Array.isArray(source.notification_preferences) ? source.notification_preferences : []
      if (prefs.length) {
        const safePrefs = prefs.map(pref => {
          const row = pref as Record<string, unknown>
          return {
            reminder_item_id: item.id,
            channel: row.channel,
            enabled: row.enabled !== false,
            lead_time: row.lead_time ?? 'at_time',
            ...(text(row.custom_time) ? { custom_time: text(row.custom_time) } : {}),
            offset_days: typeof row.offset_days === 'number' ? row.offset_days : 0,
          }
        })
        const { error } = await supabase.from('notification_preferences').insert(safePrefs)
        if (error) failures.push('notification preferences could not be restored')
      }
    } catch {
      failures.push('related data could not be restored')
    }

    if (failures.length) {
      let cleanupFailed = false
      try {
        const { error } = await supabase.from('reminder_items').delete().eq('id', item.id).eq('user_id', userId)
        cleanupFailed = Boolean(error)
      } catch {
        cleanupFailed = true
      }
      if (cleanupFailed) existingKeys.add(key)
      errors.push(`Failed to fully import ${name}: ${failures.join(', ')}${cleanupFailed ? '; cleanup failed and a partial reminder may remain' : ''}`)
      continue
    }

    existingKeys.add(key)
    imported++
  }

  return { imported, skipped, errors }
}
