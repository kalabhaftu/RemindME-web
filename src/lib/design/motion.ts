export type MotionScheme = "expressive" | "standard";
export type MotionSpeed = "fast" | "default" | "slow";
export type MotionProperty = "spatial" | "effects";

export type SpringSpec = {
  dampingRatio: number;
  stiffness: number;
};

// Material 3 Compose spring tokens v0_14_0, sampled into CSS timing functions.
// CSS transitions cannot carry spring velocity across interruption, so this is
// a rest-to-rest approximation using the published damping and stiffness.
export const MOTION_SPRINGS: Record<MotionScheme, Record<MotionSpeed, Record<MotionProperty, SpringSpec>>> = {
  expressive: {
    fast: { spatial: { dampingRatio: 0.6, stiffness: 800 }, effects: { dampingRatio: 1, stiffness: 3800 } },
    default: { spatial: { dampingRatio: 0.8, stiffness: 380 }, effects: { dampingRatio: 1, stiffness: 1600 } },
    slow: { spatial: { dampingRatio: 0.8, stiffness: 200 }, effects: { dampingRatio: 1, stiffness: 800 } },
  },
  standard: {
    fast: { spatial: { dampingRatio: 0.9, stiffness: 1400 }, effects: { dampingRatio: 1, stiffness: 3800 } },
    default: { spatial: { dampingRatio: 0.9, stiffness: 700 }, effects: { dampingRatio: 1, stiffness: 1600 } },
    slow: { spatial: { dampingRatio: 0.9, stiffness: 300 }, effects: { dampingRatio: 1, stiffness: 800 } },
  },
};

const POSITION_EPSILON = 0.001;
const VELOCITY_EPSILON_PER_SECOND = 0.02;
const SETTLED_WINDOW_MS = 200;
const SAMPLE_COUNT = 41;

function response(spec: SpringSpec, seconds: number) {
  const omega = Math.sqrt(spec.stiffness);
  const damping = spec.dampingRatio;

  if (damping < 1) {
    const dampedRatio = Math.sqrt(1 - damping * damping);
    const dampedOmega = omega * dampedRatio;
    const envelope = Math.exp(-damping * omega * seconds);
    const position = 1 - envelope * (
      Math.cos(dampedOmega * seconds)
      + (damping / dampedRatio) * Math.sin(dampedOmega * seconds)
    );
    const velocity = envelope * (omega / dampedRatio) * Math.sin(dampedOmega * seconds);
    return { position, velocity };
  }

  const envelope = Math.exp(-omega * seconds);
  return {
    position: 1 - (1 + omega * seconds) * envelope,
    velocity: omega * omega * seconds * envelope,
  };
}

export function getSpringSettleDurationMs(spec: SpringSpec) {
  for (let durationMs = 1; durationMs < 2500; durationMs += 1) {
    let settled = true;
    for (let offsetMs = 0; offsetMs <= SETTLED_WINDOW_MS; offsetMs += 4) {
      const { position, velocity } = response(spec, (durationMs + offsetMs) / 1000);
      if (
        Math.abs(1 - position) > POSITION_EPSILON
        || Math.abs(velocity) > VELOCITY_EPSILON_PER_SECOND
      ) {
        settled = false;
        break;
      }
    }
    if (settled) return durationMs;
  }
  return 2500;
}

export function getSpringEasingSamples(spec: SpringSpec, sampleCount = SAMPLE_COUNT) {
  const durationMs = getSpringSettleDurationMs(spec);
  return Array.from({ length: sampleCount }, (_, index) => {
    if (index === 0) return 0;
    if (index === sampleCount - 1) return 1;
    const { position } = response(spec, (durationMs * index) / ((sampleCount - 1) * 1000));
    return spec.dampingRatio >= 1 ? Math.min(1, Math.max(0, position)) : position;
  });
}

export function getMotionCssTokens() {
  const lines: string[] = [];
  for (const scheme of ["expressive", "standard"] as const) {
    for (const speed of ["fast", "default", "slow"] as const) {
      for (const property of ["spatial", "effects"] as const) {
        const spec = MOTION_SPRINGS[scheme][speed][property];
        const samples = getSpringEasingSamples(spec).map((value) => Number(value.toFixed(4)));
        const durationMs = getSpringSettleDurationMs(spec);
        lines.push(`  --m3-motion-spring-${scheme}-${speed}-${property}: linear(${samples.join(", ")});`);
        lines.push(`  --m3-motion-duration-${scheme}-${speed}-${property}: ${durationMs}ms;`);
      }
    }
  }
  return lines;
}
