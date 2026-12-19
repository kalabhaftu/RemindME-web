'use client'

import { useCallback, useEffect, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { CHANNELS, LEAD_TIME_OPTIONS } from '@/lib/constants'
import {
  applyNotificationPrefsOverrides,
  captureNotificationPrefsEdits,
  DEFAULT_NOTIFICATION_PREFS,
  mergeGlobalNotificationDefaults,
  parseNotificationPrefs,
  type GlobalNotificationDefaults,
  type PrefsMatrix,
  type PrefsOverrides,
} from '@/lib/notification-preferences'
import { Button, Card, Select, SelectOption, Switch, Timepicker } from 'material/react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'

export type { PrefsMatrix } from '@/lib/notification-preferences'

const PREFS_STORAGE_KEY = 'defaultPrefsMatrix'

function safeGetPreference(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeRemovePreference(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Storage can be unavailable in private or restricted browsing contexts.
  }
}

function readLocalNotificationDefaults(): PrefsMatrix {
  let matrix = DEFAULT_NOTIFICATION_PREFS
  const storedMatrix = safeGetPreference(PREFS_STORAGE_KEY)
  if (storedMatrix) {
    try {
      const parsed = parseNotificationPrefs(JSON.parse(storedMatrix))
      if (parsed) matrix = parsed
      else safeRemovePreference(PREFS_STORAGE_KEY)
    } catch {
      safeRemovePreference(PREFS_STORAGE_KEY)
    }
  }

  const storedChannels = safeGetPreference('defaultChannels')
  let defaultChannels: unknown
  if (storedChannels) {
    try {
      defaultChannels = JSON.parse(storedChannels)
    } catch {
      safeRemovePreference('defaultChannels')
    }
  }

  return mergeGlobalNotificationDefaults(matrix, {
    default_channels: defaultChannels,
    default_lead_time: safeGetPreference('defaultLeadTime'),
    default_custom_time: safeGetPreference('defaultCustomTime'),
  })
}

export const OFFSET_DAY_OPTIONS = [
  { value: '0', label: 'Same day' },
  { value: '1', label: '1 day before' },
  { value: '3', label: '3 days before' },
  { value: '7', label: '1 week before' },
  { value: '14', label: '2 weeks before' },
]

export function useDefaultPrefs(): PrefsMatrix {
  const [matrix, setMatrix] = useState<PrefsMatrix>(DEFAULT_NOTIFICATION_PREFS)

  useEffect(() => {
    if (typeof window === 'undefined') return
    let active = true
    const localDefaults = readLocalNotificationDefaults()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate persisted defaults after the stable server snapshot.
    setMatrix(localDefaults)

    const loadAccountDefaults = async () => {
      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        )
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError || !user) return

        const { data, error } = await supabase
          .from('user_settings')
          .select('default_channels, default_lead_time, default_custom_time')
          .eq('user_id', user.id)
          .maybeSingle()
        if (!active || error || !data) return

        setMatrix((current) => mergeGlobalNotificationDefaults(current, data as GlobalNotificationDefaults))
      } catch {
        // Keep the local/default values when auth or settings are temporarily unavailable.
      }
    }

    void loadAccountDefaults()
    return () => { active = false }
  }, [])

  return matrix
}

export function useEditableDefaultPrefs(defaults: PrefsMatrix): [PrefsMatrix, (next: PrefsMatrix) => void] {
  const [overrides, setOverrides] = useState<PrefsOverrides>({})
  const matrix = applyNotificationPrefsOverrides(defaults, overrides)
  const handleChange = useCallback((next: PrefsMatrix) => {
    setOverrides((current) => captureNotificationPrefsEdits(defaults, matrix, next, current))
  }, [defaults, matrix])

  return [matrix, handleChange]
}

const channelIcons = {
  email: 'mail',
  push: 'notifications',
  telegram: 'send',
  in_app: 'inbox',
} as const

export function NotificationPrefsForm({
  matrix,
  onChange,
}: {
  matrix: PrefsMatrix
  onChange: (m: PrefsMatrix) => void
}) {
  const [openTimeChannel, setOpenTimeChannel] = useState<string | null>(null)
  const handleChange = (next: PrefsMatrix) => {
    onChange(next)
  }

  return (
    <div className="grid gap-3">
      {CHANNELS.map((channel) => {
        const enabled = matrix[channel]?.enabled ?? false
        const leadTime = matrix[channel]?.lead_time ?? 'at_time'
        const channelLabel = channel.replace('_', ' ')
        const whenId = `notification-${channel}-when`
        const timeId = `notification-${channel}-time`
        const offsetId = `notification-${channel}-offset`

        const setEnabled = (checked: boolean) => handleChange({
          ...matrix,
          [channel]: { ...matrix[channel], enabled: checked },
        })

        const channelControls = (
          <section className="grid gap-4" aria-labelledby={`notification-${channel}-heading`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id={`notification-${channel}-heading`} className="m3-section-title flex items-center gap-3 capitalize">
                <MaterialSymbol name={channelIcons[channel]} size={20} />
                {channelLabel}
              </h3>
              <Switch
                id={`notification-${channel}-enabled`}
                checked={enabled}
                ariaLabel={`Enable ${channelLabel}`}
                onChange={(event) => setEnabled(event.detail.checked)}
              />
            </div>

            {enabled && <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="grid min-w-0 gap-2">
                <Select
                  id={whenId}
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="When"
                  disabled={!enabled}
                  value={leadTime}
                  onChange={(event) => {
                    const val = event.detail.value ?? 'at_time'
                    handleChange({
                      ...matrix,
                      [channel]: {
                        ...matrix[channel],
                        lead_time: val,
                        offset_days: val === 'at_time' || val === 'custom' ? 0 : matrix[channel].offset_days ?? 0,
                      },
                    })
                  }}
                >
                  {LEAD_TIME_OPTIONS.map((option) => (
                    <SelectOption key={option.value} value={option.value}>
                      {option.label}
                    </SelectOption>
                  ))}
                </Select>
              </div>

              {enabled && leadTime === 'custom' && (
                <div className="grid min-w-0 gap-2 m3-type-label-large text-on-surface-variant">
                  <span id={`${timeId}-label`} className="m3-type-body-small text-on-surface-variant">Custom time</span>
                  <Button
                    id={timeId}
                    type="button"
                    variant="outlined"
                    icon={symbolMarkup('schedule', 18)}
                    ariaLabel={`Custom time: ${matrix[channel]?.custom_time || '09:00'}`}
                    onClick={() => setOpenTimeChannel(channel)}
                  >
                    {matrix[channel]?.custom_time || '09:00'}
                  </Button>
                  <Timepicker
                    open={openTimeChannel === channel}
                    label="Custom time"
                    value={matrix[channel]?.custom_time || '09:00'}
                    onConfirm={(event) => {
                      setOpenTimeChannel(null)
                      handleChange({
                        ...matrix,
                        [channel]: { ...matrix[channel], custom_time: event.detail.value },
                      })
                    }}
                    onClose={() => setOpenTimeChannel((current) => (current === channel ? null : current))}
                  />
                </div>
              )}

              {leadTime !== 'at_time' && leadTime !== 'custom' && (
                <div className="grid min-w-0 gap-2">
                  <Select
                    id={offsetId}
                    className="w-full"
                    variant="outlined"
                    popupSurface="expressive"
                    label="Advance notice"
                    disabled={!enabled}
                    value={String(matrix[channel]?.offset_days ?? 0)}
                    onChange={(event) => {
                      const val = event.detail.value ?? '0'
                      handleChange({
                        ...matrix,
                        [channel]: { ...matrix[channel], offset_days: parseInt(val, 10) },
                      })
                    }}
                  >
                    {OFFSET_DAY_OPTIONS.map((option) => (
                      <SelectOption key={option.value} value={option.value}>
                        {option.label}
                      </SelectOption>
                    ))}
                  </Select>
                </div>
              )}
            </div>}
          </section>
        )
        return <Card key={channel} variant="filled" fullWidth>{channelControls}</Card>
      })}
    </div>
  )
}

export function prefsMatrixToPayload(matrix: PrefsMatrix): {
  channel: 'email' | 'push' | 'telegram' | 'in_app'
  enabled: boolean
  lead_time: 'at_time' | 'morning_of' | 'noon_of' | 'evening_of' | 'custom'
  custom_time?: string
  offset_days?: number
}[] {
  return (Object.keys(matrix) as Array<keyof PrefsMatrix>)
    .filter(ch => matrix[ch]?.enabled)
    .map(ch => ({
      channel: ch as 'email' | 'push' | 'telegram' | 'in_app',
      enabled: true,
      lead_time: matrix[ch].lead_time as 'at_time' | 'morning_of' | 'noon_of' | 'evening_of' | 'custom',
      offset_days: matrix[ch].lead_time === 'at_time' || matrix[ch].lead_time === 'custom'
        ? 0
        : matrix[ch].offset_days ?? 0,
      ...(matrix[ch].lead_time === 'custom' && matrix[ch].custom_time
        ? { custom_time: matrix[ch].custom_time }
        : {}),
    }))
}
