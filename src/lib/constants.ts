export const RELATIONSHIP_LABELS: Record<string, { label: string; icon: string }> = {
  family: { label: 'Family', icon: 'family_restroom' },
  partner: { label: 'Partner', icon: 'favorite' },
  friend: { label: 'Friends', icon: 'group' },
  colleague: { label: 'Colleague', icon: 'work' },
  other: { label: 'Other', icon: 'person' },
}

export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const

export const GENDER_LABELS: Record<string, { label: string }> = {
  male: { label: 'Male' },
  female: { label: 'Female' },
  nonbinary: { label: '—' },
  unspecified: { label: '—' },
}

export const ZODIAC_META: Record<string, { glyph: string }> = {
  Aries: { glyph: '♈' },
  Taurus: { glyph: '♉' },
  Gemini: { glyph: '♊' },
  Cancer: { glyph: '♋' },
  Leo: { glyph: '♌' },
  Virgo: { glyph: '♍' },
  Libra: { glyph: '♎' },
  Scorpio: { glyph: '♏' },
  Sagittarius: { glyph: '♐' },
  Capricorn: { glyph: '♑' },
  Aquarius: { glyph: '♒' },
  Pisces: { glyph: '♓' },
}

export const LEAD_TIME_OPTIONS = [
  { value: 'at_time', label: 'At time of event' },
  { value: 'morning_of', label: 'Morning of' },
  { value: 'noon_of', label: 'Noon of' },
  { value: 'evening_of', label: 'Evening of' },
  { value: 'custom', label: 'Custom time' },
] as const

export const CHANNELS = ['email', 'push', 'telegram', 'in_app'] as const

export type SortOption = 'days_asc' | 'name_asc' | 'age_desc' | 'relationship' | 'recent'
