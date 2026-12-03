'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  APPEARANCE_STORAGE_KEY,
  AppearancePreferences,
  createMaterialTheme,
  DEFAULT_APPEARANCE,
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
    return normalizeAppearance(JSON.parse(window.localStorage.getItem(APPEARANCE_STORAGE_KEY) ?? 'null'))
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
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next))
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

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const preferences = useSyncExternalStore(subscribeAppearance, getAppearanceSnapshot, getServerAppearanceSnapshot)
  const systemDark = useSyncExternalStore(subscribeSystemTheme, getSystemThemeSnapshot, getServerSystemThemeSnapshot)

  const updatePreferences = useCallback((next: Partial<AppearancePreferences>) => {
    saveAppearance(normalizeAppearance({ ...getAppearanceSnapshot(), ...next }))
  }, [])

  const resetPreferences = useCallback(() => saveAppearance(DEFAULT_APPEARANCE), [])

  useEffect(() => {
    const isDark = preferences.mode === 'dark' || preferences.mode === 'amoled' || (preferences.mode === 'system' && systemDark)
    const isAmoled = preferences.mode === 'amoled'
    const root = document.documentElement
    root.dataset.theme = isAmoled ? 'amoled' : isDark ? 'dark' : 'light'
    root.dataset.contrast = preferences.contrast
    root.dataset.density = preferences.density
    root.dataset.motion = preferences.motion
    root.dataset.navigation = preferences.navigation
    Object.entries(createMaterialTheme(preferences.seed, isDark, preferences.contrast, isAmoled)).forEach(([name, value]) => {
      root.style.setProperty(name, value)
    })
  }, [preferences, systemDark])

  const value = useMemo(() => ({ preferences, updatePreferences, resetPreferences }), [preferences, updatePreferences, resetPreferences])
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
}

export function useAppearance() {
  const context = useContext(AppearanceContext)
  if (!context) throw new Error('useAppearance must be used inside AppearanceProvider')
  return context
}
