export type MotionScheme = "expressive" | "standard";
export type MotionSpeed = "fast" | "default" | "slow";
export type MotionProperty = "spatial" | "effects";

export type SpringSpec = {
  dampingRatio: number;
  stiffness: number;
};

export type SpringState = {
  position: Float64Array;
  velocity: Float64Array;
};

/**
 * A dependency-free, unit-mass damped spring for interactive values.
 * Retargeting changes only the destination; current position and velocity are
 * retained so a new interaction continues from the motion already in flight.
 */
export class PhysicsSpring {
  private readonly positions: Float64Array;
  private readonly velocities: Float64Array;
  private targets: Float64Array;
  private springSpec: SpringSpec;

  constructor(initial: readonly number[], spec: SpringSpec, initialVelocity?: readonly number[]) {
    this.assertSpec(spec);
    if (initial.length === 0) throw new Error("A spring needs at least one value");
    if (initialVelocity && initialVelocity.length !== initial.length) {
      throw new Error("Initial velocity must match the spring value count");
    }

    this.positions = Float64Array.from(initial);
    this.velocities = initialVelocity ? Float64Array.from(initialVelocity) : new Float64Array(initial.length);
    this.targets = Float64Array.from(initial);
    this.springSpec = spec;
  }

  get state(): SpringState {
    return { position: this.positions, velocity: this.velocities };
  }

  setSpec(spec: SpringSpec) {
    this.assertSpec(spec);
    this.springSpec = spec;
  }

  retarget(target: readonly number[], initialVelocity?: readonly number[]) {
    if (target.length !== this.positions.length) throw new Error("Spring target must match the spring value count");
    if (initialVelocity && initialVelocity.length !== this.velocities.length) {
      throw new Error("Initial velocity must match the spring value count");
    }

    this.targets = Float64Array.from(target);
    if (initialVelocity) this.velocities.set(initialVelocity);
  }

  /** Advance by elapsed seconds using the exact damped-oscillator solution. */
  advance(deltaSeconds: number): SpringState {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new Error("Spring time step must be a finite non-negative number");
    }
    if (deltaSeconds === 0) return this.state;

    const omega = Math.sqrt(this.springSpec.stiffness);
    const damping = this.springSpec.dampingRatio;
    const seconds = deltaSeconds;

    for (let index = 0; index < this.positions.length; index += 1) {
      const displacement = this.positions[index] - this.targets[index];
      const velocity = this.velocities[index];
      let nextDisplacement: number;
      let nextVelocity: number;

      if (damping < 1 - 1e-6) {
        const alpha = damping * omega;
        const dampedOmega = omega * Math.sqrt(1 - damping * damping);
        const envelope = Math.exp(-alpha * seconds);
        const cosine = Math.cos(dampedOmega * seconds);
        const sine = Math.sin(dampedOmega * seconds);
        const sineCoefficient = (velocity + alpha * displacement) / dampedOmega;
        nextDisplacement = envelope * (displacement * cosine + sineCoefficient * sine);
        nextVelocity = envelope * (
          velocity * cosine
          - ((alpha * velocity + omega * omega * displacement) / dampedOmega) * sine
        );
      } else if (damping <= 1 + 1e-6) {
        const envelope = Math.exp(-omega * seconds);
        const coefficient = velocity + omega * displacement;
        nextDisplacement = envelope * (displacement + coefficient * seconds);
        nextVelocity = envelope * (velocity - omega * coefficient * seconds);
      } else {
        const root = Math.sqrt(damping * damping - 1);
        const slowRoot = -omega * (damping - root);
        const fastRoot = -omega * (damping + root);
        const slowCoefficient = (velocity - fastRoot * displacement) / (slowRoot - fastRoot);
        const fastCoefficient = displacement - slowCoefficient;
        const slowTerm = slowCoefficient * Math.exp(slowRoot * seconds);
        const fastTerm = fastCoefficient * Math.exp(fastRoot * seconds);
        nextDisplacement = slowTerm + fastTerm;
        nextVelocity = slowRoot * slowTerm + fastRoot * fastTerm;
      }

      this.positions[index] = this.targets[index] + nextDisplacement;
      this.velocities[index] = nextVelocity;
    }

    return this.state;
  }

  isSettled(positionTolerance = 0.01, velocityTolerance = 0.02) {
    for (let index = 0; index < this.positions.length; index += 1) {
      if (
        Math.abs(this.targets[index] - this.positions[index]) > positionTolerance
        || Math.abs(this.velocities[index]) > velocityTolerance
      ) return false;
    }
    return true;
  }

  finish() {
    this.positions.set(this.targets);
    this.velocities.fill(0);
    return this.state;
  }

  private assertSpec(spec: SpringSpec) {
    if (!Number.isFinite(spec.stiffness) || spec.stiffness <= 0) {
      throw new Error("Spring stiffness must be a positive finite number");
    }
    if (!Number.isFinite(spec.dampingRatio) || spec.dampingRatio < 0) {
      throw new Error("Spring damping ratio must be a non-negative finite number");
    }
  }
}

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
