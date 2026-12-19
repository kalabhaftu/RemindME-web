export type M3ButtonVariant = 'elevated' | 'filled' | 'tonal' | 'outlined' | 'text' | 'danger'
export type M3ButtonToggleVariant = 'elevated' | 'filled' | 'tonal' | 'outlined'
export type M3ButtonSize = 'xs' | 's' | 'm' | 'l' | 'xl'
export type M3ButtonShape = 'round' | 'square'

export const M3_BUTTON_VARIANT_CLASS: Record<M3ButtonVariant, string> = {
  elevated: 'm3-button-elevated',
  filled: '',
  tonal: 'm3-button-tonal',
  outlined: 'm3-button-outlined',
  text: 'm3-button-text',
  danger: 'm3-button-danger',
}
