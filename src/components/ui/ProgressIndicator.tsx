import { cn } from '@/lib/cn'

// Mirrors the M3 linear indicator's 240 × 10dp container and separate 40dp
// determinate / 20dp indeterminate wavelengths. SVG keeps the visual lightweight;
// the exposed progressbar semantics remain native ARIA.
const VIEW_WIDTH = 240
const VIEW_HEIGHT = 10
const CENTER_Y = VIEW_HEIGHT / 2
const WAVE_AMPLITUDE = 3

function createWavePath(amplitude: number, wavelength: number) {
  const segments: string[] = []
  const quarterWave = wavelength / 4
  for (let x = 0; x < VIEW_WIDTH; x += wavelength) {
    segments.push(
      `Q ${x + quarterWave} ${CENTER_Y - amplitude} ${x + wavelength / 2} ${CENTER_Y}`,
      `Q ${x + wavelength * 0.75} ${CENTER_Y + amplitude} ${x + wavelength} ${CENTER_Y}`,
    )
  }
  return `M 0 ${CENTER_Y} ${segments.join(' ')}`
}

const FLAT_PATH = createWavePath(0, 40)
const DETERMINATE_WAVE_PATH = createWavePath(WAVE_AMPLITUDE, 40)
const INDETERMINATE_WAVE_PATH = createWavePath(WAVE_AMPLITUDE, 20)

export interface M3WavyProgressIndicatorProps {
  /** Fraction from 0 to 1. Omit for an indeterminate wait. */
  progress?: number
  label: string
  className?: string
}

export function M3WavyProgressIndicator({ progress, label, className }: M3WavyProgressIndicatorProps) {
  const determinateProgress = progress === undefined
    ? undefined
    : Math.min(1, Math.max(0, progress))
  const isWavy = determinateProgress === undefined || (determinateProgress > 0.1 && determinateProgress < 0.95)
  const trackPath = determinateProgress === undefined
    ? INDETERMINATE_WAVE_PATH
    : isWavy
      ? DETERMINATE_WAVE_PATH
      : FLAT_PATH

  return (
    <svg
      className={cn(
        'm3-wavy-progress',
        determinateProgress === undefined ? 'm3-wavy-progress-indeterminate' : 'm3-wavy-progress-determinate',
        className,
      )}
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      preserveAspectRatio="none"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={determinateProgress === undefined ? undefined : Math.round(determinateProgress * 100)}
      aria-valuetext={determinateProgress === undefined ? undefined : `${Math.round(determinateProgress * 100)}%`}
      data-wavy={isWavy ? 'true' : 'false'}
    >
      <path className="m3-wavy-progress-track" d={trackPath} pathLength={1000} aria-hidden="true" />
      {determinateProgress === undefined ? (
        <>
          <path className="m3-wavy-progress-active m3-wavy-progress-first" d={INDETERMINATE_WAVE_PATH} pathLength={1000} aria-hidden="true" />
          <path className="m3-wavy-progress-active m3-wavy-progress-second" d={INDETERMINATE_WAVE_PATH} pathLength={1000} aria-hidden="true" />
        </>
      ) : (
        <>
          <path
            className="m3-wavy-progress-active"
            d={isWavy ? DETERMINATE_WAVE_PATH : FLAT_PATH}
            pathLength={1000}
            strokeDasharray={`${determinateProgress * 1000} 1000`}
            aria-hidden="true"
          />
          {determinateProgress < 1 && (
            <circle className="m3-wavy-progress-stop" cx={VIEW_WIDTH - 2} cy={CENTER_Y} r="2" aria-hidden="true" />
          )}
        </>
      )}
    </svg>
  )
}
