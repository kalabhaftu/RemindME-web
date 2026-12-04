'use client'

import { useState, useEffect } from 'react'
import { CHANNELS, LEAD_TIME_OPTIONS } from '@/lib/constants'
import { CustomSelect } from './CustomSelect'
import { CustomCheckbox } from './CustomCheckbox'

export type PrefsMatrix = Record<string, {
  enabled: boolean
  lead_time: string
  custom_time?: string
  offset_days?: number
}>

const DEFAULT_MATRIX: PrefsMatrix = {
  email: { enabled: true, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
  push: { enabled: true, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
  telegram: { enabled: false, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
  in_app: { enabled: true, lead_time: 'at_time', custom_time: '09:00', offset_days: 0 },
}

const PREFS_STORAGE_KEY = 'defaultPrefsMatrix'

export const OFFSET_DAY_OPTIONS = [
  { value: '0', label: 'Same day' },
  { value: '1', label: '1 day before' },
  { value: '3', label: '3 days before' },
  { value: '7', label: '1 week before' },
  { value: '14', label: '2 weeks before' },
]

export function useDefaultPrefs(): PrefsMatrix {
  const [matrix, setMatrix] = useState<PrefsMatrix>(DEFAULT_MATRIX)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const storedMatrix = localStorage.getItem(PREFS_STORAGE_KEY)
    if (storedMatrix) {
      try {
        const parsed = JSON.parse(storedMatrix) as Partial<PrefsMatrix>
        const merged = Object.fromEntries(
          Object.entries(DEFAULT_MATRIX).map(([channel, fallback]) => [
            channel,
            { ...fallback, ...(parsed[channel] ?? {}) },
          ])
        ) as PrefsMatrix
        setMatrix(merged)
        return
      } catch {
        localStorage.removeItem(PREFS_STORAGE_KEY)
      }
    }
    const storedChannels = localStorage.getItem('defaultChannels')
    const storedLead = localStorage.getItem('defaultLeadTime')
    const storedCustom = localStorage.getItem('defaultCustomTime')
    if (storedChannels && storedLead) {
      const channels = JSON.parse(storedChannels)
      setMatrix({
        email: { enabled: channels.email ?? false, lead_time: storedLead, custom_time: storedCustom || '09:00', offset_days: 0 },
        push: { enabled: channels.push ?? false, lead_time: storedLead, custom_time: storedCustom || '09:00', offset_days: 0 },
        telegram: { enabled: channels.telegram ?? false, lead_time: storedLead, custom_time: storedCustom || '09:00', offset_days: 0 },
        in_app: { enabled: channels.in_app ?? false, lead_time: storedLead, custom_time: storedCustom || '09:00', offset_days: 0 },
      })
    }
  }, [])

  return matrix
}

export function NotificationPrefsForm({
  matrix,
  onChange,
}: {
  matrix: PrefsMatrix
  onChange: (m: PrefsMatrix) => void
}) {
  const handleChange = (next: PrefsMatrix) => {
    onChange(next)
    if (typeof window !== 'undefined') {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next))
    }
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

        return (
          <section key={channel} className="m3-card grid gap-4 p-4 sm:p-5" aria-labelledby={`notification-${channel}-heading`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id={`notification-${channel}-heading`} className="m3-section-title capitalize">{channelLabel}</h3>
              <CustomCheckbox
                id={`notification-${channel}-enabled`}
                checked={enabled}
                onChange={(checked) => handleChange({
                  ...matrix,
                  [channel]: { ...matrix[channel], enabled: checked },
                })}
                label={`Enable ${channelLabel}`}
              />
            </div>

            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <label htmlFor={whenId} className="grid min-w-0 gap-2 text-sm font-medium text-on-surface-variant">
                <span>When</span>
                <CustomSelect
                  id={whenId}
                  className="m3-notification-control"
                  disabled={!enabled}
                  value={leadTime}
                  onChange={(val) => handleChange({
                    ...matrix,
                    [channel]: {
                      ...matrix[channel],
                      lead_time: val,
                      offset_days: val === 'at_time' || val === 'custom' ? 0 : matrix[channel].offset_days ?? 0,
                    },
                  })}
                  options={LEAD_TIME_OPTIONS as unknown as { value: string; label: string }[]}
                />
              </label>

              {enabled && leadTime === 'custom' && (
                <label htmlFor={timeId} className="grid min-w-0 gap-2 text-sm font-medium text-on-surface-variant">
                  <span>Custom time</span>
                  <input
                    id={timeId}
                    type="time"
                    value={matrix[channel]?.custom_time || '09:00'}
                    onChange={(event) => handleChange({
                      ...matrix,
                      [channel]: { ...matrix[channel], custom_time: event.target.value },
                    })}
                    className="m3-field m3-notification-control w-full px-3"
                  />
                </label>
              )}

              {leadTime !== 'at_time' && leadTime !== 'custom' && (
                <label htmlFor={offsetId} className="grid min-w-0 gap-2 text-sm font-medium text-on-surface-variant">
                  <span>Advance notice</span>
                  <CustomSelect
                    id={offsetId}
                    className="m3-notification-control"
                    disabled={!enabled}
                    value={String(matrix[channel]?.offset_days ?? 0)}
                    onChange={(val) => handleChange({
                      ...matrix,
                      [channel]: { ...matrix[channel], offset_days: parseInt(val, 10) },
                    })}
                    options={OFFSET_DAY_OPTIONS}
                  />
                </label>
              )}
            </div>
          </section>
        )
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
