import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createMaterialTheme,
  CURATED_PALETTES,
  DEFAULT_APPEARANCE,
  migrateLegacyAppearance,
  normalizeAppearance,
  normalizeSeed,
} from '../src/lib/design/theme.ts'
import { M3_EXPRESSIVE_SHAPE_NAMES } from '../src/components/ui/shape-catalog.ts'
import { materialShapeClipPath } from '../src/lib/design/expressive-shapes.mjs'

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16) / 255)
    const [red, green, blue] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

describe('Material 3 Expressive appearance preferences', () => {
  it('accepts six-digit seeds and normalizes casing', () => {
    assert.equal(normalizeSeed('#A1B2C3'), '#a1b2c3')
    assert.equal(normalizeSeed('not-a-color'), DEFAULT_APPEARANCE.seed)
  })

  it('migrates the old high contrast choice and motion settings', () => {
    const migrated = migrateLegacyAppearance({ contrast: 'high', motion: 'full' })
    assert.equal(migrated.contrast, 'medium')
    assert.equal(migrated.motion, 'expressive')
  })

  it('preserves the new high contrast option', () => {
    assert.equal(normalizeAppearance({ contrast: 'high' }).contrast, 'high')
  })

  it('keeps valid settings and replaces invalid values with defaults', () => {
    assert.deepEqual(normalizeAppearance({
      mode: 'amoled', seed: '#123ABC', contrast: 'high', density: 'compact',
      motion: 'reduced', navigation: 'rail',
    }), {
      mode: 'amoled', seed: '#123abc', contrast: 'high', density: 'compact',
      motion: 'reduced', navigation: 'rail',
    })
    assert.deepEqual(normalizeAppearance({ mode: 'unknown', seed: '#123', density: 'large' }), DEFAULT_APPEARANCE)
  })

  it('generates complete, valid light and dark expressive role palettes', () => {
    for (const isDark of [false, true]) {
      const theme = createMaterialTheme('#5367d5', isDark, 'standard')
      for (const role of ['--m3-primary', '--m3-on-primary', '--m3-surface', '--m3-on-surface', '--m3-outline']) {
        assert.ok(theme[role], `missing ${role}`)
      }
      for (const [role, color] of Object.entries(theme)) {
        assert.match(role, /^--m3-[a-z0-9-]+$/)
        assert.match(color, /^#[0-9a-f]{6}$/i)
      }
    }
  })

  it('uses distinct contrast levels and forces AMOLED surfaces to black', () => {
    const standard = createMaterialTheme('#315fce', true, 'standard')
    const medium = createMaterialTheme('#315fce', true, 'medium')
    const high = createMaterialTheme('#315fce', true, 'high')
    assert.notEqual(standard['--m3-outline'], medium['--m3-outline'])
    assert.notEqual(medium['--m3-outline'], high['--m3-outline'])

    const amoled = createMaterialTheme('#315fce', true, 'standard', true)
    const surfaceRoles = [
      '--m3-background', '--m3-surface', '--m3-surface-variant', '--m3-surface-dim', '--m3-surface-bright',
      '--m3-surface-container-lowest', '--m3-surface-container-low', '--m3-surface-container',
      '--m3-surface-container-high', '--m3-surface-container-highest',
    ]
    assert.ok(surfaceRoles.every((role) => amoled[role] === '#000000'))
  })

  it('meets 4.5:1 for semantic text pairs across seeds, modes, and contrast levels', () => {
    const pairs = [
      ['--m3-primary', '--m3-on-primary'],
      ['--m3-primary-container', '--m3-on-primary-container'],
      ['--m3-secondary', '--m3-on-secondary'],
      ['--m3-secondary-container', '--m3-on-secondary-container'],
      ['--m3-tertiary', '--m3-on-tertiary'],
      ['--m3-tertiary-container', '--m3-on-tertiary-container'],
      ['--m3-error', '--m3-on-error'],
      ['--m3-error-container', '--m3-on-error-container'],
      ['--m3-background', '--m3-on-background'],
      ['--m3-surface', '--m3-on-surface'],
      ['--m3-surface-variant', '--m3-on-surface-variant'],
      ['--m3-inverse-surface', '--m3-inverse-on-surface'],
      ['--m3-primary-fixed', '--m3-on-primary-fixed'],
      ['--m3-primary-fixed-dim', '--m3-on-primary-fixed-variant'],
      ['--m3-secondary-fixed', '--m3-on-secondary-fixed'],
      ['--m3-secondary-fixed-dim', '--m3-on-secondary-fixed-variant'],
      ['--m3-tertiary-fixed', '--m3-on-tertiary-fixed'],
      ['--m3-tertiary-fixed-dim', '--m3-on-tertiary-fixed-variant'],
    ]
    for (const seed of ['#5367d5', '#00a0a0', '#e34815']) {
      for (const isDark of [false, true]) {
        for (const contrast of ['standard', 'medium', 'high']) {
          const theme = createMaterialTheme(seed, isDark, contrast)
          for (const [background, foreground] of pairs) {
            assert.ok(
              contrastRatio(theme[foreground], theme[background]) >= 4.5,
              `${seed} ${isDark ? 'dark' : 'light'} ${contrast}: ${foreground} on ${background}`,
            )
          }

          const minimumStatusContrast = contrast === 'high' ? 7 : contrast === 'medium' ? 5 : 4.5
          const statusSurfaces = [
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
          ]
          for (const status of ['success', 'warning']) {
            assert.ok(
              contrastRatio(theme[`--m3-${status}`], theme[`--m3-on-${status}`]) >= minimumStatusContrast,
              `${seed} ${isDark ? 'dark' : 'light'} ${contrast}: ${status} on its status color`,
            )
            for (const surface of statusSurfaces) {
              assert.ok(
                contrastRatio(theme[`--m3-${status}`], theme[surface]) >= minimumStatusContrast,
                `${seed} ${isDark ? 'dark' : 'light'} ${contrast}: ${status} on ${surface}`,
              )
            }
          }
        }
      }
    }
  })

  it('meets 3:1 for outlines and accent icons on app surfaces across curated themes', () => {
    const surfaceRoles = [
      '--m3-surface',
      '--m3-surface-container-low',
      '--m3-surface-container',
      '--m3-surface-container-high',
      '--m3-surface-container-highest',
    ]
    const nonTextForegroundRoles = [
      '--m3-outline',
      '--m3-primary',
      '--m3-secondary',
      '--m3-tertiary',
      '--m3-error',
    ]

    for (const { seed } of CURATED_PALETTES) {
      for (const isDark of [false, true]) {
        for (const contrast of ['standard', 'medium', 'high']) {
          for (const amoled of isDark ? [false, true] : [false]) {
            const theme = createMaterialTheme(seed, isDark, contrast, amoled)
            for (const foreground of nonTextForegroundRoles) {
              for (const background of surfaceRoles) {
                assert.ok(
                  contrastRatio(theme[foreground], theme[background]) >= 3,
                  `${seed} ${isDark ? 'dark' : 'light'} ${amoled ? 'AMOLED ' : ''}${contrast}: ${foreground} on ${background}`,
                )
              }
            }
          }
        }
      }
    }
  })

  it('keeps on-surface text readable on generated surface roles including AMOLED', () => {
    const pairs = [
      ['--m3-on-background', '--m3-background'],
      ['--m3-on-surface', '--m3-background'],
      ['--m3-on-surface', '--m3-surface'],
      ['--m3-on-surface', '--m3-surface-container-lowest'],
      ['--m3-on-surface', '--m3-surface-container-low'],
      ['--m3-on-surface', '--m3-surface-container'],
      ['--m3-on-surface', '--m3-surface-container-high'],
      ['--m3-on-surface', '--m3-surface-container-highest'],
      ['--m3-on-surface-variant', '--m3-surface-variant'],
      ['--m3-on-surface-variant', '--m3-surface'],
      ['--m3-on-surface-variant', '--m3-surface-container-low'],
      ['--m3-on-surface-variant', '--m3-surface-container'],
      ['--m3-on-surface-variant', '--m3-surface-container-high'],
      ['--m3-on-surface-variant', '--m3-surface-container-highest'],
    ]

    for (const { seed } of CURATED_PALETTES) {
      for (const isDark of [false, true]) {
        for (const contrast of ['standard', 'medium', 'high']) {
          for (const amoled of isDark ? [false, true] : [false]) {
            const theme = createMaterialTheme(seed, isDark, contrast, amoled)
            for (const [foreground, background] of pairs) {
              assert.ok(
                contrastRatio(theme[foreground], theme[background]) >= 4.5,
                `${seed} ${isDark ? 'dark' : 'light'} ${amoled ? 'AMOLED ' : ''}${contrast}: ${foreground} on ${background}`,
              )
            }
          }
        }
      }
    }
  })

  it('keeps semantic success and warning text readable against their generated colors', () => {
    for (const { seed } of CURATED_PALETTES) {
      for (const isDark of [false, true]) {
        for (const contrast of ['standard', 'medium', 'high']) {
          for (const amoled of isDark ? [false, true] : [false]) {
            const theme = createMaterialTheme(seed, isDark, contrast, amoled)
            const minimum = contrast === 'high' ? 7 : contrast === 'medium' ? 5 : 4.5

            for (const status of ['success', 'warning']) {
              assert.ok(
                contrastRatio(theme[`--m3-on-${status}`], theme[`--m3-${status}`]) >= minimum,
                `${seed} ${isDark ? 'dark' : 'light'} ${amoled ? 'AMOLED ' : ''}${contrast}: on-${status} on ${status}`,
              )
            }
          }
        }
      }
    }
  })

  it('exposes 35 distinct expressive shape names', () => {
    assert.equal(M3_EXPRESSIVE_SHAPE_NAMES.length, 35)
    assert.equal(new Set(M3_EXPRESSIVE_SHAPE_NAMES).size, 35)
  })

  it('generates a normalized clip path for every expressive shape', () => {
    for (const shape of M3_EXPRESSIVE_SHAPE_NAMES) {
      const clipPath = materialShapeClipPath(shape)
      assert.match(clipPath, /^polygon\(/, shape)
      const points = clipPath.slice('polygon('.length, -1).split(',')
      assert.equal(points.length, 96, shape)
      for (const point of points) {
        const [x, y] = point.trim().replaceAll('%', '').split(/\s+/).map(Number)
        assert.ok(Number.isFinite(x) && Number.isFinite(y), `${shape}: finite coordinates`)
        assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${shape}: coordinates fit the mask`)
      }
    }
  })
})
