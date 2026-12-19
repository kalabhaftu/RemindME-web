'use client'

import { Button, Card, Chip, Divider, Radio, Radios } from 'material/react'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/AppShell'
import { useAppearance } from '@/components/theme/AppearanceProvider'
import { CURATED_PALETTES, THEME_VARIANTS, type ThemeMode } from '@/lib/design/theme'
import styles from './appearance.module.css'

const themeModes: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Follow system' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'amoled', label: 'AMOLED black' },
]

function ChoiceButton({
  label,
  selected,
  onSelect,
  color,
}: {
  label: string
  selected: boolean
  onSelect: () => void
  color?: string
}) {
  return (
    <Button
      className={styles.choice}
      variant="outlined"
      toggle
      selected={selected}
      onChange={(event) => {
        if (event.detail.selected) onSelect()
      }}
    >
      <span className={styles.choiceLabel}>
        {color && <span className={styles.swatch} style={{ backgroundColor: color }} aria-hidden="true" />}
        {label}
      </span>
    </Button>
  )
}

function RadioOptions<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <Radios
      aria-label={label}
      value={value}
      onChange={(event) => {
        const option = options.find((item) => item.value === event.detail.value)
        if (option) onChange(option.value)
      }}
    >
      {options.map((option) => <Radio key={option.value} value={option.value} label={option.label} />)}
    </Radios>
  )
}

function AppearanceSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card fullWidth variant="filled" className={styles.section}>
      <div className={styles.sectionContent}>
        <h2 className="m3-type-title-medium-emphasized">{title}</h2>
        {children}
      </div>
    </Card>
  )
}

export default function AppearancePage() {
  const { preferences, updatePreferences, resetPreferences } = useAppearance()

  return (
    <AppShell title="Appearance">
      <div className={styles.page}>
        <h1 className="sr-only">Appearance</h1>

        <AppearanceSection title="Live preview">
          <Card
            fullWidth
            variant="outlined"
            className={styles.preview}
            avatar={<span className={styles.avatar} aria-hidden="true">A</span>}
            headline="Alex's Birthday"
            headingLevel={3}
            subhead={
              <span className={styles.previewDetails}>
                <span>Turns 28 · In 3 days</span>
                <Chip label="Morning · 9:00 AM" />
              </span>
            }
          />
        </AppearanceSection>

        <AppearanceSection title="Theme mode">
          <div className={styles.choiceGrid} role="group" aria-label="Theme mode">
            {themeModes.map(({ value, label }) => (
              <ChoiceButton
                key={value}
                label={label}
                selected={preferences.mode === value}
                onSelect={() => updatePreferences({ mode: value })}
              />
            ))}
          </div>
        </AppearanceSection>

        <AppearanceSection title="Color & Material You">
          <h3 id="curated-themes-heading" className="m3-type-title-small">Curated themes</h3>
          <div className={`${styles.choiceGrid} ${styles.paletteGrid}`} role="group" aria-labelledby="curated-themes-heading">
            {CURATED_PALETTES.map(({ name, seed }) => (
              <ChoiceButton
                key={seed}
                label={name}
                color={seed}
                selected={preferences.seed === seed}
                onSelect={() => updatePreferences({ seed })}
              />
            ))}
          </div>

          <Divider />
          <label className={styles.colorPicker} htmlFor="custom-seed-color">
            <span className="m3-type-title-small">Custom seed color</span>
            <input
              id="custom-seed-color"
              type="color"
              value={preferences.seed}
              onChange={(event) => updatePreferences({ seed: event.target.value })}
            />
          </label>

          <Divider />
          <h3 id="theme-variant-heading" className="m3-type-title-small">Theme variant</h3>
          <div className={styles.choiceGrid} role="group" aria-labelledby="theme-variant-heading">
            {THEME_VARIANTS.map(({ value, label }) => (
              <ChoiceButton
                key={value}
                label={label}
                selected={preferences.variant === value}
                onSelect={() => updatePreferences({ variant: value })}
              />
            ))}
          </div>

          <Divider />
          <h3 className="m3-type-title-small">Contrast</h3>
          <RadioOptions
            label="Contrast"
            value={preferences.contrast}
            options={[
              { value: 'standard', label: 'Standard' },
              { value: 'medium', label: 'Medium contrast' },
              { value: 'high', label: 'High contrast' },
            ]}
            onChange={(contrast) => updatePreferences({ contrast })}
          />
        </AppearanceSection>

        <AppearanceSection title="Layout density">
          <RadioOptions
            label="Layout density"
            value={preferences.density}
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' },
            ]}
            onChange={(density) => updatePreferences({ density })}
          />
        </AppearanceSection>

        <AppearanceSection title="Motion & animations">
          <RadioOptions
            label="Motion preference"
            value={preferences.motion}
            options={[
              { value: 'system', label: 'Follow system' },
              { value: 'expressive', label: 'Expressive' },
              { value: 'standard', label: 'Standard' },
              { value: 'reduced', label: 'Reduced' },
            ]}
            onChange={(motion) => updatePreferences({ motion })}
          />
        </AppearanceSection>

        <AppearanceSection title="Navigation on larger screens">
          <p className="m3-type-body-small text-on-surface-variant">
            Navigation uses the bottom bar below 600 px. Adaptive expands the rail from 1600 px.
          </p>
          <RadioOptions
            label="Navigation layout"
            value={preferences.navigation}
            options={[
              { value: 'system', label: 'Adaptive' },
              { value: 'rail', label: 'Navigation rail' },
              { value: 'expanded', label: 'Expanded rail' },
            ]}
            onChange={(navigation) => updatePreferences({ navigation })}
          />
        </AppearanceSection>

        <Button className={styles.reset} variant="tonal" label="Reset appearance" onClick={resetPreferences} />
      </div>
    </AppShell>
  )
}
