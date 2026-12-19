'use client'

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import {
  APPEARANCE_STORAGE_KEY,
  AppearancePreferences,
  createMaterialTheme,
  DEFAULT_APPEARANCE,
  LEGACY_APPEARANCE_STORAGE_KEY,
  migrateLegacyAppearance,
  normalizeAppearance,
} from '@/lib/design/theme'

type AppearanceContextValue = {
  preferences: AppearancePreferences
  updatePreferences: (next: Partial<AppearancePreferences>) => void
  resetPreferences: () => void
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null)

function readPreferences(): AppearancePreferences {
  try {
    const currentValue = window.localStorage.getItem(APPEARANCE_STORAGE_KEY)
    if (currentValue) return normalizeAppearance(JSON.parse(currentValue))

    const legacyValue = window.localStorage.getItem(LEGACY_APPEARANCE_STORAGE_KEY)
    if (!legacyValue) return DEFAULT_APPEARANCE

    const migrated = migrateLegacyAppearance(JSON.parse(legacyValue))
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(migrated))
    return migrated
  } catch {
    return DEFAULT_APPEARANCE
  }
}

let appearanceSnapshot = DEFAULT_APPEARANCE
let loadedFromStorage = false
const appearanceListeners = new Set<() => void>()

function getAppearanceSnapshot() {
  if (typeof window !== 'undefined' && !loadedFromStorage) {
    appearanceSnapshot = readPreferences()
    loadedFromStorage = true
  }
  return appearanceSnapshot
}

function subscribeAppearance(listener: () => void) {
  appearanceListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== APPEARANCE_STORAGE_KEY) return
    appearanceSnapshot = readPreferences()
    loadedFromStorage = true
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    appearanceListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function saveAppearance(next: AppearancePreferences) {
  appearanceSnapshot = next
  loadedFromStorage = true
  const serialized = serializeAppearance(next)
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, serialized)
  } catch {
    // Appearance remains usable for this session if persistent storage is unavailable.
  }
  appearanceListeners.forEach((listener) => listener())
}

const getServerAppearanceSnapshot = () => DEFAULT_APPEARANCE

function subscribeSystemTheme(listener: () => void) {
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

function getSystemThemeSnapshot() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const getServerSystemThemeSnapshot = () => false

function applyAppearance(preferences: AppearancePreferences, systemDark: boolean) {
  const isAmoled = preferences.mode === 'amoled'
  const isDark = isAmoled || preferences.mode === 'dark' || (preferences.mode === 'system' && systemDark)
  const root = document.documentElement
  root.dataset.theme = isAmoled ? 'amoled' : isDark ? 'dark' : 'light'
  root.dataset.contrast = preferences.contrast
  root.dataset.density = preferences.density
  root.dataset.motion = preferences.motion
  root.dataset.navigation = preferences.navigation

  const themeTokens = createMaterialTheme(preferences.seed, isDark, preferences.contrast, isAmoled, preferences.variant)
  Object.entries(themeTokens).forEach(([name, value]) => root.style.setProperty(name, value))
  return themeTokens
}

function resolvedSystemDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function serializeAppearance(preferences: AppearancePreferences) {
  const systemDark = resolvedSystemDark()
  const tokens = applyAppearance(preferences, systemDark)
  const isDark = preferences.mode === 'amoled' || preferences.mode === 'dark' || (preferences.mode === 'system' && systemDark)
  return JSON.stringify({ ...preferences, themeTokens: tokens, themeIsDark: isDark })
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const preferences = useSyncExternalStore(subscribeAppearance, getAppearanceSnapshot, getServerAppearanceSnapshot)
  const systemDark = useSyncExternalStore(subscribeSystemTheme, getSystemThemeSnapshot, getServerSystemThemeSnapshot)

  const updatePreferences = useCallback((next: Partial<AppearancePreferences>) => {
    saveAppearance(normalizeAppearance({ ...getAppearanceSnapshot(), ...next }))
  }, [])

  const resetPreferences = useCallback(() => saveAppearance(DEFAULT_APPEARANCE), [])

  useLayoutEffect(() => {
    const themeTokens = applyAppearance(preferences, systemDark)
    const isDark = preferences.mode === 'amoled' || preferences.mode === 'dark' || (preferences.mode === 'system' && systemDark)
    document.documentElement.removeAttribute('data-appearance-pending')
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ ...preferences, themeTokens, themeIsDark: isDark }))
    } catch {
      // The applied theme still works when local storage is unavailable.
    }
  }, [preferences, systemDark])

  const value = useMemo(() => ({ preferences, updatePreferences, resetPreferences }), [preferences, updatePreferences, resetPreferences])
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
}

export function useAppearance() {
  const context = useContext(AppearanceContext)
  if (!context) throw new Error('useAppearance must be used inside AppearanceProvider')
  return context
}
