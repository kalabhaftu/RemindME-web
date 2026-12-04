'use client'

import { AppShell } from '@/components/AppShell'
import { useAppearance } from '@/components/theme/AppearanceProvider'
import { CURATED_PALETTES, DensityMode, MotionMode, NavigationMode, ThemeMode } from '@/lib/design/theme'
import { Check } from 'lucide-react'

const themeModes: { value: ThemeMode; label: string; description: string }[] = [
  { value: 'system', label: 'Follow system', description: 'Match your device appearance' },
  { value: 'light', label: 'Light', description: 'Bright surfaces' },
  { value: 'dark', label: 'Dark', description: 'Tonal dark surfaces' },
  { value: 'amoled', label: 'AMOLED black', description: 'Black background and surfaces' },
]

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
      <legend className="mb-2 text-base font-semibold text-on-surface">{label}</legend>
      <div className="m3-choice-grid">
        {options.map((option) => {
          const selected = value === option.value
          return (
            <label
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
              <span className="m3-choice-indicator" aria-hidden="true">{selected && <Check size={16} strokeWidth={2.5} />}</span>
              <span className="min-w-0 text-start">
                <span className="block font-semibold text-on-surface">{option.label}</span>
                {option.description && <span className="mt-1 block text-sm text-on-surface-variant">{option.description}</span>}
              </span>
            </label>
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

        <section className="m3-card m3-appearance-section" aria-labelledby="color-heading">
          <h2 id="color-heading" className="m3-section-title">Color and Material You</h2>
          <p className="m3-section-supporting">Choose a seed color. Material Color Utilities generates the accessible tonal roles for the whole app.</p>

          <div className="m3-palette-grid" aria-label="Curated color palettes">
            {CURATED_PALETTES.map((palette) => {
              const selected = preferences.seed === palette.seed
              return (
                <button
                  key={palette.name}
                  type="button"
                  aria-pressed={selected}
                  className={`m3-palette-choice${selected ? ' m3-palette-choice-selected' : ''}`}
                  onClick={() => updatePreferences({ seed: palette.seed })}
                >
                  <span className="m3-palette-swatch" style={{ backgroundColor: palette.seed }} aria-hidden="true" />
                  <span>{palette.name}</span>
                  {selected && <span className="sr-only">selected</span>}
                </button>
              )
            })}
          </div>

          <label className="m3-color-picker-row" htmlFor="custom-seed-color">
            <span>
              <span className="block font-semibold text-on-surface">Custom seed color</span>
              <span className="mt-1 block text-sm text-on-surface-variant">Used to generate this theme’s color palette</span>
            </span>
            <input
              id="custom-seed-color"
              type="color"
              value={preferences.seed}
              onChange={(event) => updatePreferences({ seed: event.target.value })}
              aria-label="Choose custom theme seed color"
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
          <p className="m3-section-supporting">Choose how much information fits on a screen.</p>
          <ChoiceGroup<DensityMode>
            label="Density"
            value={preferences.density}
            options={[
              { value: 'comfortable', label: 'Comfortable', description: 'More room between controls' },
              { value: 'compact', label: 'Compact', description: 'Denser lists and layouts' },
            ]}
            onChange={(density) => updatePreferences({ density })}
          />
        </section>

        <section className="m3-card m3-appearance-section" aria-labelledby="motion-heading">
          <h2 id="motion-heading" className="m3-section-title">Motion</h2>
          <p className="m3-section-supporting">Choose how much motion the interface uses. System follows your device preference.</p>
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
          <p className="m3-section-supporting">Small screens use bottom navigation; this preference applies when there is room for a side rail.</p>
          <ChoiceGroup<NavigationMode>
            label="Navigation layout"
            value={preferences.navigation}
            options={[
              { value: 'system', label: 'Adaptive' },
              { value: 'rail', label: 'Navigation rail' },
              { value: 'expanded', label: 'Expanded drawer' },
            ]}
            onChange={(navigation) => updatePreferences({ navigation })}
          />
        </section>

        <div className="m3-appearance-actions">
          <button className="m3-button m3-button-outlined" type="button" onClick={resetPreferences}>Reset appearance</button>
        </div>
      </div>
    </AppShell>
  )
}
