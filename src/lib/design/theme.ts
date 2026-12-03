import { argbFromHex, hexFromArgb, Hct, SchemeTonalSpot } from '@material/material-color-utilities'

export type ThemeMode = 'system' | 'light' | 'dark' | 'amoled'
export type ContrastMode = 'standard' | 'high'
export type DensityMode = 'comfortable' | 'compact'
export type MotionMode = 'system' | 'full' | 'reduced'
export type NavigationMode = 'system' | 'rail' | 'expanded'

export type AppearancePreferences = {
  mode: ThemeMode
  seed: string
  contrast: ContrastMode
  density: DensityMode
  motion: MotionMode
  navigation: NavigationMode
}

export const APPEARANCE_STORAGE_KEY = 'remindme-appearance-v1'

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  mode: 'system',
  seed: '#5367d5',
  contrast: 'standard',
  density: 'comfortable',
  motion: 'system',
  navigation: 'system',
}

export const CURATED_PALETTES = [
  { name: 'Cobalt', seed: '#315fce' },
  { name: 'Sage', seed: '#386a57' },
  { name: 'Terracotta', seed: '#a34223' },
  { name: 'Violet', seed: '#6750a4' },
  { name: 'Ocean', seed: '#006a7a' },
] as const

const cssRoleNames = {
  primary: 'primary',
  onPrimary: 'on-primary',
  primaryContainer: 'primary-container',
  onPrimaryContainer: 'on-primary-container',
  secondary: 'secondary',
  onSecondary: 'on-secondary',
  secondaryContainer: 'secondary-container',
  onSecondaryContainer: 'on-secondary-container',
  tertiary: 'tertiary',
  onTertiary: 'on-tertiary',
  tertiaryContainer: 'tertiary-container',
  onTertiaryContainer: 'on-tertiary-container',
  error: 'error',
  onError: 'on-error',
  errorContainer: 'error-container',
  onErrorContainer: 'on-error-container',
  background: 'background',
  onBackground: 'on-background',
  surface: 'surface',
  onSurface: 'on-surface',
  surfaceVariant: 'surface-variant',
  onSurfaceVariant: 'on-surface-variant',
  outline: 'outline',
  outlineVariant: 'outline-variant',
  inverseSurface: 'inverse-surface',
  inverseOnSurface: 'inverse-on-surface',
  inversePrimary: 'inverse-primary',
  surfaceDim: 'surface-dim',
  surfaceBright: 'surface-bright',
  surfaceContainerLowest: 'surface-container-lowest',
  surfaceContainerLow: 'surface-container-low',
  surfaceContainer: 'surface-container',
  surfaceContainerHigh: 'surface-container-high',
  surfaceContainerHighest: 'surface-container-highest',
} as const

export function normalizeSeed(seed: string): string {
  return /^#[\da-f]{6}$/i.test(seed) ? seed.toLowerCase() : DEFAULT_APPEARANCE.seed
}

export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== 'object') return DEFAULT_APPEARANCE
  const candidate = value as Partial<AppearancePreferences>
  return {
    mode: ['system', 'light', 'dark', 'amoled'].includes(candidate.mode ?? '') ? candidate.mode! : DEFAULT_APPEARANCE.mode,
    seed: normalizeSeed(candidate.seed ?? DEFAULT_APPEARANCE.seed),
    contrast: ['standard', 'high'].includes(candidate.contrast ?? '') ? candidate.contrast! : DEFAULT_APPEARANCE.contrast,
    density: ['comfortable', 'compact'].includes(candidate.density ?? '') ? candidate.density! : DEFAULT_APPEARANCE.density,
    motion: ['system', 'full', 'reduced'].includes(candidate.motion ?? '') ? candidate.motion! : DEFAULT_APPEARANCE.motion,
    navigation: ['system', 'rail', 'expanded'].includes(candidate.navigation ?? '') ? candidate.navigation! : DEFAULT_APPEARANCE.navigation,
  }
}

export function createMaterialTheme(seed: string, isDark: boolean, contrast: ContrastMode, amoled = false): Record<string, string> {
  const scheme = new SchemeTonalSpot(
    Hct.fromInt(argbFromHex(normalizeSeed(seed))),
    isDark,
    contrast === 'high' ? 0.5 : 0,
    '2025',
  )

  const colors = scheme.colors
  const values = {
    primary: colors.primary(),
    onPrimary: colors.onPrimary(),
    primaryContainer: colors.primaryContainer(),
    onPrimaryContainer: colors.onPrimaryContainer(),
    secondary: colors.secondary(),
    onSecondary: colors.onSecondary(),
    secondaryContainer: colors.secondaryContainer(),
    onSecondaryContainer: colors.onSecondaryContainer(),
    tertiary: colors.tertiary(),
    onTertiary: colors.onTertiary(),
    tertiaryContainer: colors.tertiaryContainer(),
    onTertiaryContainer: colors.onTertiaryContainer(),
    error: colors.error(),
    onError: colors.onError(),
    errorContainer: colors.errorContainer(),
    onErrorContainer: colors.onErrorContainer(),
    background: colors.background(),
    onBackground: colors.onBackground(),
    surface: colors.surface(),
    onSurface: colors.onSurface(),
    surfaceVariant: colors.surfaceVariant(),
    onSurfaceVariant: colors.onSurfaceVariant(),
    outline: colors.outline(),
    outlineVariant: colors.outlineVariant(),
    inverseSurface: colors.inverseSurface(),
    inverseOnSurface: colors.inverseOnSurface(),
    inversePrimary: colors.inversePrimary(),
    surfaceDim: colors.surfaceDim(),
    surfaceBright: colors.surfaceBright(),
    surfaceContainerLowest: colors.surfaceContainerLowest(),
    surfaceContainerLow: colors.surfaceContainerLow(),
    surfaceContainer: colors.surfaceContainer(),
    surfaceContainerHigh: colors.surfaceContainerHigh(),
    surfaceContainerHighest: colors.surfaceContainerHighest(),
  }

  const tokens = Object.fromEntries(
    Object.entries(values).map(([role, color]) => [`--m3-${cssRoleNames[role as keyof typeof cssRoleNames]}`, hexFromArgb(color.getArgb(scheme))]),
  )

  if (amoled) {
    Object.assign(tokens, {
      '--m3-background': '#000000',
      '--m3-surface': '#000000',
      '--m3-surface-container-lowest': '#000000',
      '--m3-surface-container-low': '#050505',
      '--m3-surface-container': '#0a0a0a',
      '--m3-surface-container-high': '#101010',
      '--m3-surface-container-highest': '#161616',
      '--m3-surface-dim': '#000000',
    })
  }

  return tokens as Record<string, string>
}
