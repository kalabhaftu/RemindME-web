/** Compose stable and transient description IDs for the shared date-picker input. */
export function mergeDateFieldDescriptionIds(
  originalDescription: string | null,
  describedBy?: string,
  errorId?: string,
): string | null {
  const ids = [originalDescription, describedBy, errorId]
    .flatMap((value) => value?.trim().split(/\s+/) ?? [])
    .filter(Boolean)

  return ids.length > 0 ? [...new Set(ids)].join(' ') : null
}
