import { argbFromHex, hexFromArgb, Hct, SchemeExpressive, TonalPalette } from '@material/material-color-utilities'

export type ThemeMode = 'system' | 'light' | 'dark' | 'amoled'
export type ContrastMode = 'standard' | 'medium' | 'high'
export type DensityMode = 'comfortable' | 'compact'
export type MotionMode = 'system' | 'expressive' | 'standard' | 'reduced'
export type NavigationMode = 'system' | 'rail' | 'expanded'

export type AppearancePreferences = {
  mode: ThemeMode
  seed: string
  contrast: ContrastMode
  density: DensityMode
  motion: MotionMode
  navigation: NavigationMode
}

export const APPEARANCE_STORAGE_KEY = 'remindme-appearance-v2'
export const LEGACY_APPEARANCE_STORAGE_KEY = 'remindme-appearance-v1'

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
  primaryFixed: 'primary-fixed',
  primaryFixedDim: 'primary-fixed-dim',
  onPrimaryFixed: 'on-primary-fixed',
  onPrimaryFixedVariant: 'on-primary-fixed-variant',
  primaryDim: 'primary-dim',
  secondary: 'secondary',
  onSecondary: 'on-secondary',
  secondaryContainer: 'secondary-container',
  onSecondaryContainer: 'on-secondary-container',
  secondaryFixed: 'secondary-fixed',
  secondaryFixedDim: 'secondary-fixed-dim',
  onSecondaryFixed: 'on-secondary-fixed',
  onSecondaryFixedVariant: 'on-secondary-fixed-variant',
  secondaryDim: 'secondary-dim',
  tertiary: 'tertiary',
  onTertiary: 'on-tertiary',
  tertiaryContainer: 'tertiary-container',
  onTertiaryContainer: 'on-tertiary-container',
  tertiaryFixed: 'tertiary-fixed',
  tertiaryFixedDim: 'tertiary-fixed-dim',
  onTertiaryFixed: 'on-tertiary-fixed',
  onTertiaryFixedVariant: 'on-tertiary-fixed-variant',
  tertiaryDim: 'tertiary-dim',
  error: 'error',
  onError: 'on-error',
  errorContainer: 'error-container',
  onErrorContainer: 'on-error-container',
  errorDim: 'error-dim',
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
  shadow: 'shadow',
  scrim: 'scrim',
  surfaceTint: 'surface-tint',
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

function relativeLuminance(argb: number): number {
  const channels = [16, 8, 0].map((shift) => ((argb >> shift) & 0xff) / 255)
  const [red, green, blue] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(first: number, second: number): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function accessibleSemanticTone(
  palette: TonalPalette,
  preferredTone: number,
  isDark: boolean,
  backgrounds: number[],
  minimumContrast: number,
): { tone: number; color: number } {
  for (let step = 0; step <= 100; step += 1) {
    const tone = preferredTone + (isDark ? step : -step)
    if (tone < 0 || tone > 100) continue
    const color = palette.tone(tone)
    if (backgrounds.every((background) => contrastRatio(color, background) >= minimumContrast)) {
      return { tone, color }
    }
  }
  throw new Error('Unable to generate a readable semantic status color for this theme')
}

export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== 'object') return DEFAULT_APPEARANCE
  const candidate = value as Partial<AppearancePreferences>
  return {
    mode: ['system', 'light', 'dark', 'amoled'].includes(candidate.mode ?? '') ? candidate.mode! : DEFAULT_APPEARANCE.mode,
    seed: normalizeSeed(candidate.seed ?? DEFAULT_APPEARANCE.seed),
    contrast: ['standard', 'medium', 'high'].includes(candidate.contrast ?? '') ? candidate.contrast! : DEFAULT_APPEARANCE.contrast,
    density: ['comfortable', 'compact'].includes(candidate.density ?? '') ? candidate.density! : DEFAULT_APPEARANCE.density,
    motion: (candidate.motion as string | undefined) === 'full' ? 'expressive' : ['system', 'expressive', 'standard', 'reduced'].includes(candidate.motion ?? '') ? candidate.motion! : DEFAULT_APPEARANCE.motion,
    navigation: ['system', 'rail', 'expanded'].includes(candidate.navigation ?? '') ? candidate.navigation! : DEFAULT_APPEARANCE.navigation,
  }
}

/** Migrate v1's former `high` (0.5 contrast) choice to v2's `medium`. */
export function migrateLegacyAppearance(value: unknown): AppearancePreferences {
  if (!value || typeof value !== 'object') return DEFAULT_APPEARANCE
  const candidate = value as Partial<AppearancePreferences>
  return normalizeAppearance({
    ...candidate,
    contrast: candidate.contrast === 'high' ? 'medium' : candidate.contrast,
  })
}

export function createMaterialTheme(seed: string, isDark: boolean, contrast: ContrastMode, amoled = false): Record<string, string> {
  const contrastLevel = contrast === 'high' ? 1 : contrast === 'medium' ? 0.5 : 0
  const scheme = new SchemeExpressive(
    Hct.fromInt(argbFromHex(normalizeSeed(seed))),
    isDark,
    contrastLevel,
    '2025',
  )

  const colors = scheme.colors
  const values = {
    primary: colors.primary(),
    onPrimary: colors.onPrimary(),
    primaryContainer: colors.primaryContainer(),
    onPrimaryContainer: colors.onPrimaryContainer(),
    primaryFixed: colors.primaryFixed(),
    primaryFixedDim: colors.primaryFixedDim(),
    onPrimaryFixed: colors.onPrimaryFixed(),
    onPrimaryFixedVariant: colors.onPrimaryFixedVariant(),
    primaryDim: colors.primaryDim() ?? colors.primary(),
    secondary: colors.secondary(),
    onSecondary: colors.onSecondary(),
    secondaryContainer: colors.secondaryContainer(),
    onSecondaryContainer: colors.onSecondaryContainer(),
    secondaryFixed: colors.secondaryFixed(),
    secondaryFixedDim: colors.secondaryFixedDim(),
    onSecondaryFixed: colors.onSecondaryFixed(),
    onSecondaryFixedVariant: colors.onSecondaryFixedVariant(),
    secondaryDim: colors.secondaryDim() ?? colors.secondary(),
    tertiary: colors.tertiary(),
    onTertiary: colors.onTertiary(),
    tertiaryContainer: colors.tertiaryContainer(),
    onTertiaryContainer: colors.onTertiaryContainer(),
    tertiaryFixed: colors.tertiaryFixed(),
    tertiaryFixedDim: colors.tertiaryFixedDim(),
    onTertiaryFixed: colors.onTertiaryFixed(),
    onTertiaryFixedVariant: colors.onTertiaryFixedVariant(),
    tertiaryDim: colors.tertiaryDim() ?? colors.tertiary(),
    error: colors.error(),
    onError: colors.onError(),
    errorContainer: colors.errorContainer(),
    onErrorContainer: colors.onErrorContainer(),
    errorDim: colors.errorDim() ?? colors.error(),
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
    shadow: colors.shadow(),
    scrim: colors.scrim(),
    surfaceTint: colors.surfaceTint(),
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
      '--m3-surface-variant': '#000000',
      '--m3-surface-bright': '#000000',
      '--m3-surface-container-lowest': '#000000',
      '--m3-surface-container-low': '#000000',
      '--m3-surface-container': '#000000',
      '--m3-surface-container-high': '#000000',
      '--m3-surface-container-highest': '#000000',
      '--m3-surface-dim': '#000000',
    })
  }

  const statusBackgrounds = [
    '--m3-background',
    '--m3-surface',
    '--m3-surface-variant',
    '--m3-surface-dim',
    '--m3-surface-bright',
    '--m3-surface-container-lowest',
    '--m3-surface-container-low',
    '--m3-surface-container',
    '--m3-surface-container-high',
    '--m3-surface-container-highest',
  ].map((role) => argbFromHex(tokens[role]))
  const minimumStatusContrast = contrast === 'high' ? 7 : contrast === 'medium' ? 5 : 4.5
  const statusPalettes = [
    { name: 'success', palette: TonalPalette.fromHueAndChroma(145, 36) },
    { name: 'warning', palette: TonalPalette.fromHueAndChroma(82, 40) },
  ]

  for (const { name, palette } of statusPalettes) {
    const status = accessibleSemanticTone(palette, isDark ? 80 : 40, isDark, statusBackgrounds, minimumStatusContrast)
    const onStatus = palette.tone(status.tone >= 50 ? 0 : 100)
    tokens[`--m3-${name}`] = hexFromArgb(status.color)
    tokens[`--m3-on-${name}`] = hexFromArgb(onStatus)
  }

  return tokens as Record<string, string>
}
