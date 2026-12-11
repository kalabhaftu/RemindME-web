import {
  materialShape,
  pointOnCurve,
  polygonBounds,
  radialProfile,
} from 'material/core/shapes'

/** @typedef {import('material/core/shapes').MaterialShapeName} MaterialShapeName */

const SHAPE_SAMPLE_COUNT = 96
const CONTOUR_STEPS_PER_CURVE = 8
/** @type {Map<MaterialShapeName, string>} */
const clipPaths = new Map()

/** @param {MaterialShapeName} name */
function radialClipPath(name) {
  const profile = radialProfile(materialShape(name), SHAPE_SAMPLE_COUNT)
  const points = Array.from(profile.radii, (radius, index) => {
    const angle = (index / SHAPE_SAMPLE_COUNT) * Math.PI * 2
    const normalizedRadius = radius / profile.maxRadius
    const x = 50 + Math.cos(angle) * normalizedRadius * 50
    const y = 50 + Math.sin(angle) * normalizedRadius * 50
    return `${x.toFixed(2)}% ${y.toFixed(2)}%`
  })
  return `polygon(${points.join(',')})`
}

/** @param {MaterialShapeName} name */
function contourClipPath(name) {
  const shape = materialShape(name)
  const contour = shape.cubics.flatMap((cubic) =>
    Array.from({ length: CONTOUR_STEPS_PER_CURVE }, (_, step) =>
      pointOnCurve(cubic, step / CONTOUR_STEPS_PER_CURVE),
    ),
  )
  const bounds = polygonBounds(shape)
  const centerX = (bounds[0] + bounds[2]) / 2
  const centerY = (bounds[1] + bounds[3]) / 2
  const size = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1])
  const cumulativeLengths = [0]

  for (let index = 0; index < contour.length; index += 1) {
    const current = contour[index]
    const next = contour[(index + 1) % contour.length]
    cumulativeLengths.push(
      cumulativeLengths[index] + Math.hypot(next[0] - current[0], next[1] - current[1]),
    )
  }

  const perimeter = cumulativeLengths.at(-1) ?? 0
  const points = Array.from({ length: SHAPE_SAMPLE_COUNT }, (_, sample) => {
    const distance = (sample / SHAPE_SAMPLE_COUNT) * perimeter
    let segment = 0
    while (segment < contour.length - 1 && cumulativeLengths[segment + 1] < distance) segment += 1

    const start = contour[segment]
    const end = contour[(segment + 1) % contour.length]
    const segmentLength = cumulativeLengths[segment + 1] - cumulativeLengths[segment]
    const progress = segmentLength === 0 ? 0 : (distance - cumulativeLengths[segment]) / segmentLength
    const x = start[0] + (end[0] - start[0]) * progress
    const y = start[1] + (end[1] - start[1]) * progress
    return `${(50 + ((x - centerX) / size) * 100).toFixed(2)}% ${(50 + ((y - centerY) / size) * 100).toFixed(2)}%`
  })

  return `polygon(${points.join(',')})`
}

/** Returns a normalized 96-point CSS polygon for any Material shape, including concave forms.
 * @param {MaterialShapeName} name
 */
export function materialShapeClipPath(name) {
  const cached = clipPaths.get(name)
  if (cached) return cached

  let path
  try {
    path = radialClipPath(name)
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('not star-shaped around its centroid')) throw error
    path = contourClipPath(name)
  }

  clipPaths.set(name, path)
  return path
}
