export function getNameInitials(name: string): string {
  const words = name.trim().split(/\s+/).slice(0, 2)
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null
  const initials = words.map((word) => {
    if (!segmenter) return Array.from(word)[0] ?? ''
    return segmenter.segment(word)[Symbol.iterator]().next().value?.segment ?? ''
  }).join('').toUpperCase()

  return initials || 'R'
}
