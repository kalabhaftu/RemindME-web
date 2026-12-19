import {
  APPEARANCE_STORAGE_KEY,
  createMaterialTheme,
  LEGACY_APPEARANCE_STORAGE_KEY,
  migrateLegacyAppearance,
  normalizeAppearance,
} from '@/lib/design/theme'

function bootstrapAppearance() {
  try {
    const root = document.documentElement
    const currentValue = window.localStorage.getItem(APPEARANCE_STORAGE_KEY)
    const legacyValue = currentValue ? null : window.localStorage.getItem(LEGACY_APPEARANCE_STORAGE_KEY)
    const storedValue = currentValue ?? legacyValue
    if (!storedValue) return

    const stored = JSON.parse(storedValue) as Record<string, unknown>
    const preferences = legacyValue ? migrateLegacyAppearance(stored) : normalizeAppearance(stored)
    const isAmoled = preferences.mode === 'amoled'
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = isAmoled || preferences.mode === 'dark' || (preferences.mode === 'system' && systemDark)
    const cachedThemeMatchesMode = preferences.mode !== 'system' || stored.themeIsDark === isDark
    const themeTokens = !isAmoled && cachedThemeMatchesMode && stored.themeTokens && typeof stored.themeTokens === 'object'
      ? stored.themeTokens as Record<string, unknown>
      : createMaterialTheme(preferences.seed, isDark, preferences.contrast, isAmoled, preferences.variant)

    root.dataset.theme = isAmoled ? 'amoled' : isDark ? 'dark' : 'light'
    root.dataset.contrast = preferences.contrast
    root.dataset.density = preferences.density
    root.dataset.motion = preferences.motion
    root.dataset.navigation = preferences.navigation

    for (const [name, value] of Object.entries(themeTokens)) {
      if (/^--m3-[a-z0-9-]+$/i.test(name) && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
        root.style.setProperty(name, value)
      }
    }

    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ ...preferences, themeTokens, themeIsDark: isDark }))
  } catch {
    // Keep the CSS default theme if preferences or browser storage are unavailable.
  } finally {
    document.documentElement.removeAttribute('data-appearance-pending')
  }
}

bootstrapAppearance()
