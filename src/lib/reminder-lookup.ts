export function resolveReminderLookup<T>(
  data: T | null,
  error: { message: string } | null,
): T | null {
  if (error) throw new Error(error.message)
  return data
}
