/**
 * Fixed-timestep simulation clock with dt clamping and hit-stop support.
 * Keeps combat physics identical on 60Hz, 100Hz, and 120Hz displays.
 */

export const FIXED_DT_MS = 1000 / 60;
export const MAX_FRAME_DELTA_MS = 100;

export class SimulationClock {
  constructor() {
    this.accumulatorMs = 0;
    this.hitStopMs = 0;
    this.elapsedMs = 0;
    this.paused = false;
  }

  /**
   * Trigger a crisp impact freeze-frame (hit-stop).
   * @param {number} ms
   */
  triggerHitStop(ms) {
    if (ms > this.hitStopMs) {
      this.hitStopMs = ms;
    }
  }

  /**
   * Advance the clock by raw frame delta and invoke fixed-step callback.
   * @param {number} rawDeltaMs
   * @param {(dtMs: number) => void} stepFn
   * @returns {number} number of simulation steps executed
   */
  advance(rawDeltaMs, stepFn) {
    if (this.paused) return 0;

    const clamped = Math.max(0, Math.min(rawDeltaMs, MAX_FRAME_DELTA_MS));

    if (this.hitStopMs > 0) {
      this.hitStopMs = Math.max(0, this.hitStopMs - clamped);
      return 0;
    }

    this.accumulatorMs += clamped;
    let steps = 0;
    while (this.accumulatorMs >= FIXED_DT_MS) {
      this.accumulatorMs -= FIXED_DT_MS;
      this.elapsedMs += FIXED_DT_MS;
      stepFn(FIXED_DT_MS);
      steps++;
    }
    return steps;
  }

  reset() {
    this.accumulatorMs = 0;
    this.hitStopMs = 0;
    this.elapsedMs = 0;
  }
}
