import { isCompleteLocalDateTime } from '@/lib/date-time-local'

export type PersonFormFieldErrors = {
  name?: string
  birthdate?: string
  customRelationship?: string
}

export function validatePersonForm(input: {
  name: string
  birthdate: string
  relationship: string
  customRelationship: string
}): PersonFormFieldErrors {
  const errors: PersonFormFieldErrors = {}
  if (!input.name.trim()) errors.name = 'Enter a name.'
  if (!isCompleteLocalDateTime(input.birthdate)) errors.birthdate = 'Choose the birth date and time.'
  if (input.relationship === 'other' && !input.customRelationship.trim()) {
    errors.customRelationship = 'Enter the custom relationship.'
  }
  return errors
}
