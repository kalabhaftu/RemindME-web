import { CHANNELS, LEAD_TIME_OPTIONS } from './constants'

export type NotificationChannel = typeof CHANNELS[number]

export type NotificationPreference = {
  enabled: boolean
  lead_time: string
  custom_time?: string
  offset_days?: number
}

export type PrefsMatrix = Record<NotificationChannel, NotificationPreference>
export type PrefsOverrides = Partial<Record<NotificationChannel, Partial<NotificationPreference>>>

export type GlobalNotificationDefaults = {
  default_channels?: unknown
  default_lead_time?: unknown
  default_custom_time?: unknown
}

export const DEFAULT_NOTIFICATION_PREFS: PrefsMatrix = {
  email: { enabled: true, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
  push: { enabled: true, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
  telegram: { enabled: false, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
  in_app: { enabled: true, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
}

const LEAD_TIME_VALUES = new Set<string>(LEAD_TIME_OPTIONS.map(({ value }) => value))

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function isValidLeadTime(value: unknown): value is string {
  return typeof value === 'string' && LEAD_TIME_VALUES.has(value)
}

/** Parses saved preferences without allowing corrupted or stale fields into the form. */
export function parseNotificationPrefs(value: unknown): PrefsMatrix | null {
  if (!isRecord(value)) return null

  return Object.fromEntries(CHANNELS.map((channel) => {
    const saved = isRecord(value[channel]) ? value[channel] : {}
    const fallback = DEFAULT_NOTIFICATION_PREFS[channel]
    return [channel, {
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : fallback.enabled,
      lead_time: isValidLeadTime(saved.lead_time) ? saved.lead_time : fallback.lead_time,
      custom_time: isValidTime(saved.custom_time) ? saved.custom_time : fallback.custom_time,
      offset_days: typeof saved.offset_days === 'number' && Number.isInteger(saved.offset_days) && saved.offset_days >= 0
        ? saved.offset_days
        : fallback.offset_days,
    }]
  })) as PrefsMatrix
}

/** Applies account-wide Settings values while preserving per-channel notice offsets. */
export function mergeGlobalNotificationDefaults(
  base: PrefsMatrix,
  settings: GlobalNotificationDefaults,
): PrefsMatrix {
  const channels = isRecord(settings.default_channels) ? settings.default_channels : {}
  const leadTime = isValidLeadTime(settings.default_lead_time) ? settings.default_lead_time : undefined
  const customTime = isValidTime(settings.default_custom_time) ? settings.default_custom_time : undefined

  return Object.fromEntries(CHANNELS.map((channel) => [channel, {
    ...base[channel],
    ...(typeof channels[channel] === 'boolean' ? { enabled: channels[channel] } : {}),
    ...(leadTime ? { lead_time: leadTime } : {}),
    ...(customTime ? { custom_time: customTime } : {}),
  }])) as PrefsMatrix
}

/** Applies validated template-level channel and lead-time defaults over account defaults. */
export function applyTemplateNotificationDefaults(
  base: PrefsMatrix,
  enabledChannels: readonly string[] | null,
  leadTime: string | null,
): PrefsMatrix {
  if (enabledChannels === null && leadTime === null) return base

  const validChannels = enabledChannels === null
    ? null
    : new Set(enabledChannels.filter((channel): channel is NotificationChannel =>
      (CHANNELS as readonly string[]).includes(channel),
    ))
  const validLeadTime = leadTime && isValidLeadTime(leadTime) ? leadTime : undefined

  return Object.fromEntries(CHANNELS.map((channel) => [channel, {
    ...base[channel],
    ...(validChannels ? { enabled: validChannels.has(channel) } : {}),
    ...(validLeadTime ? {
      lead_time: validLeadTime,
      offset_days: 0,
    } : {}),
  }])) as PrefsMatrix
}

/** Keeps user edits local to this reminder form while global defaults hydrate or change. */
export function captureNotificationPrefsEdits(
  defaults: PrefsMatrix,
  visible: PrefsMatrix,
  next: PrefsMatrix,
  previous: PrefsOverrides,
): PrefsOverrides {
  const result: PrefsOverrides = { ...previous }
  const fields: (keyof NotificationPreference)[] = ['enabled', 'lead_time', 'custom_time', 'offset_days']

  for (const channel of CHANNELS) {
    const channelOverrides = { ...previous[channel] }
    for (const field of fields) {
      if (Object.is(next[channel][field], visible[channel][field])) continue
      if (Object.is(next[channel][field], defaults[channel][field])) delete channelOverrides[field]
      else if (field === 'enabled') channelOverrides.enabled = next[channel].enabled
      else if (field === 'lead_time') channelOverrides.lead_time = next[channel].lead_time
      else if (field === 'custom_time') channelOverrides.custom_time = next[channel].custom_time
      else channelOverrides.offset_days = next[channel].offset_days
    }

    if (Object.keys(channelOverrides).length) result[channel] = channelOverrides
    else delete result[channel]
  }

  return result
}

export function applyNotificationPrefsOverrides(defaults: PrefsMatrix, overrides: PrefsOverrides): PrefsMatrix {
  return Object.fromEntries(CHANNELS.map((channel) => [channel, {
    ...defaults[channel],
    ...(overrides[channel] ?? {}),
  }])) as PrefsMatrix
}
