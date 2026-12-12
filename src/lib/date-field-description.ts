/** Compose description IDs that already belong to the picker's shadow tree. */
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

/** Resolve light-DOM description IDs to text that can be mirrored into the picker shadow tree. */
export function resolveDateFieldDescriptionText(
  describedBy: string | undefined,
  errorId: string | undefined,
  resolveText: (id: string) => string | null | undefined,
  descriptionText?: string,
): string | null {
  const ids = [describedBy, errorId]
    .flatMap((value) => value?.trim().split(/\s+/) ?? [])
    .filter(Boolean)
  const descriptions = [descriptionText, ...ids.map((id) => resolveText(id))]
    .map((text) => text?.trim())
    .filter((text): text is string => Boolean(text))
  return descriptions.length > 0 ? [...new Set(descriptions)].join(' ') : null
}
