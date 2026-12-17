const MAX_AVATAR_BYTES = 5 * 1024 * 1024

const ACCEPTED_AVATAR_TYPES = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

export function isValidAvatarUpload(value: FormDataEntryValue | null): value is File {
  return value instanceof File
    && value.size > 0
    && value.size <= MAX_AVATAR_BYTES
    && ACCEPTED_AVATAR_TYPES.has(value.type)
}
