'use client'

import { useRef, type ReactNode } from 'react'
import { AppShell } from '@/components/AppShell'
import { M3Button } from '@/components/ui/Button'
import { useInteractiveSpringValue } from '@/components/ui/useInteractiveSpringValue'
import { useAppearance } from '@/components/theme/AppearanceProvider'
import { CURATED_PALETTES, DensityMode, MotionMode, NavigationMode, ThemeMode } from '@/lib/design/theme'

const themeModes: { value: ThemeMode; label: string; description: string }[] = [
  { value: 'system', label: 'Follow system', description: 'Match your device appearance' },
  { value: 'light', label: 'Light', description: 'Bright surfaces' },
  { value: 'dark', label: 'Dark', description: 'Tonal dark surfaces' },
  { value: 'amoled', label: 'AMOLED black', description: 'Black background and surfaces' },
]

function initialChoiceScale() {
  return 1
}

function targetChoiceScale(element: HTMLElement) {
  return element.matches(':active') ? 0.99 : 1
}

function SpringChoiceLabel({ className, children }: { className: string; children: ReactNode }) {
  const elementRef = useRef<HTMLLabelElement>(null)
  useInteractiveSpringValue({
    elementRef,
    variable: '--m3-appearance-choice-press-scale',
    initialValue: initialChoiceScale,
    targetValue: targetChoiceScale,
  })

  return <label ref={elementRef} className={className}>{children}</label>
}

function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  label: string
  value: T
  options: { value: T; label: string; description?: string }[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <fieldset className={`grid gap-3 border-0 p-0 ${className}`}>
      <legend className="m3-type-title-small-emphasized mb-2 text-on-surface">{label}</legend>
      <div className="m3-choice-grid">
        {options.map((option) => {
          const selected = value === option.value
          return (
            <SpringChoiceLabel
              key={option.value}
              className={`m3-choice${selected ? ' m3-choice-selected' : ''}`}
            >
              <input
                type="radio"
                name={label}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
              />
              <span className="m3-choice-indicator" aria-hidden="true" />
              <span className="min-w-0 text-start">
                <span className="m3-type-label-large-emphasized block text-on-surface">{option.label}</span>
                {option.description && <span className="mt-1 block text-sm text-on-surface-variant">{option.description}</span>}
              </span>
            </SpringChoiceLabel>
          )
        })}
      </div>
    </fieldset>
  )
}

export default function AppearancePage() {
  const { preferences, updatePreferences, resetPreferences } = useAppearance()

  return (
    <AppShell title="Appearance">
      <h1 className="m3-page-title">Appearance</h1>
      <p className="m3-page-description">Choose the colors, density, and motion that feel right. Changes apply across RemindME and stay on this device.</p>

      <div className="m3-appearance-layout">
        <section className="m3-card m3-appearance-preview" aria-labelledby="appearance-preview-heading">
          <div>
            <h2 className="m3-section-title" id="appearance-preview-heading">Live preview</h2>
            <p className="m3-section-supporting">Sample controls update with your chosen theme.</p>
          </div>
          <div className="m3-preview-surface" role="img" aria-label="Example primary action, secondary container, and surface colors">
            <span className="m3-preview-label">Primary action</span>
            <span className="m3-preview-button">Save changes</span>
            <span className="m3-preview-secondary">Secondary surface</span>
          </div>
        </section>

        <section className="m3-card m3-appearance-section">
          <ChoiceGroup
            label="Theme mode"
            className="m3-theme-mode-choice-group"
            value={preferences.mode}
            options={themeModes}
            onChange={(mode) => updatePreferences({ mode })}
          />
        </section>

        <section className="m3-card m3-appearance-section m3-appearance-color-section" aria-labelledby="color-heading">
          <h2 id="color-heading" className="m3-section-title">Color and Material You</h2>
          <p className="m3-section-supporting">Choose a seed color. Material Color Utilities generates the accessible tonal roles for the whole app.</p>

          <fieldset className="m3-palette-fieldset">
            <legend className="m3-palette-legend m3-type-title-small-emphasized text-on-surface">Curated color palettes</legend>
            <div className="m3-palette-grid">
              {CURATED_PALETTES.map((palette) => {
                const selected = preferences.seed === palette.seed
                return (
                  <SpringChoiceLabel
                    key={palette.name}
                    className={`m3-palette-choice${selected ? ' m3-palette-choice-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="appearance-palette"
                      value={palette.seed}
                      checked={selected}
                      onChange={() => updatePreferences({ seed: palette.seed })}
                    />
                    <span className="m3-palette-swatch" style={{ backgroundColor: palette.seed }} aria-hidden="true" />
                    <span className="m3-palette-label m3-type-label-large-emphasized">{palette.name}</span>
                  </SpringChoiceLabel>
                )
              })}
            </div>
          </fieldset>

          <label className="m3-color-picker-row" htmlFor="custom-seed-color">
            <span>
              <span className="m3-type-label-large-emphasized block text-on-surface">Custom seed color</span>
              <span className="mt-1 block text-sm text-on-surface-variant">Used to generate this theme’s color palette</span>
            </span>
            <input
              id="custom-seed-color"
              type="color"
              value={preferences.seed}
              onChange={(event) => updatePreferences({ seed: event.target.value })}
            />
          </label>

          <div className="m3-choice-group-spaced">
            <ChoiceGroup
              label="Contrast"
              value={preferences.contrast}
              options={[
                { value: 'standard' as const, label: 'Standard', description: 'Default color contrast' },
                { value: 'medium' as const, label: 'Medium contrast', description: 'Increase contrast moderately' },
                { value: 'high' as const, label: 'High contrast', description: 'Increase contrast further' },
              ]}
              onChange={(contrast) => updatePreferences({ contrast })}
            />
          </div>
        </section>

        <section className="m3-card m3-appearance-section" aria-labelledby="density-heading">
          <h2 id="density-heading" className="m3-section-title">Content density</h2>
          <p className="m3-section-supporting">Compact mode tightens shared spacing and selected control heights. Text size stays the same, and interactive targets stay at least 48 px.</p>
          <ChoiceGroup<DensityMode>
            label="Density"
            value={preferences.density}
            options={[
              { value: 'comfortable', label: 'Comfortable', description: 'Standard spacing and control heights' },
              { value: 'compact', label: 'Compact', description: 'Tighter spacing, shorter fields, rows, and summary cards' },
            ]}
            onChange={(density) => updatePreferences({ density })}
          />
        </section>

        <section className="m3-card m3-appearance-section" aria-labelledby="motion-heading">
          <h2 id="motion-heading" className="m3-section-title">Motion</h2>
          <p className="m3-section-supporting">Choose how much motion the interface uses. System follows your device preference, and your device’s Reduce Motion setting is always respected.</p>
          <ChoiceGroup<MotionMode>
            label="Motion preference"
            value={preferences.motion}
            options={[
              { value: 'system', label: 'Follow system', description: 'Use your device preference' },
              { value: 'expressive', label: 'Expressive', description: 'Spring-based expressive motion' },
              { value: 'standard', label: 'Standard', description: 'Spring-based standard motion' },
              { value: 'reduced', label: 'Reduced', description: 'Minimize non-essential motion' },
            ]}
            onChange={(motion) => updatePreferences({ motion })}
          />
        </section>

        <section className="m3-card m3-appearance-section" aria-labelledby="navigation-heading">
          <h2 id="navigation-heading" className="m3-section-title">Navigation on larger screens</h2>
          <p className="m3-section-supporting">Below 600 px, navigation uses the bottom bar. From 600 px up, it uses a navigation rail. Adaptive expands the rail at 1600 px; choose Expanded rail to keep labels visible on smaller screens. Navigation rail keeps icons compact at every width.</p>
          <ChoiceGroup<NavigationMode>
            label="Navigation layout"
            value={preferences.navigation}
            options={[
              { value: 'system', label: 'Adaptive', description: 'Bottom bar below 600 px, compact rail from 600 px, expanded rail from 1600 px' },
              { value: 'rail', label: 'Navigation rail', description: 'Keep the compact icon rail from 600 px up' },
              { value: 'expanded', label: 'Expanded rail', description: 'Show the rail labels from 600 px up' },
            ]}
            onChange={(navigation) => updatePreferences({ navigation })}
          />
        </section>

        <div className="m3-appearance-actions">
          <M3Button variant="outlined" type="button" onClick={resetPreferences}>Reset appearance</M3Button>
        </div>
      </div>
    </AppShell>
  )
}
