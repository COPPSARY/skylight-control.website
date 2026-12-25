/** The springs of the app (crates/glass/src/motion.rs), which Skylight has too: one stiffness for everything. */

/** Radians a second. The app has a period of 62 ms. */
export const SPEED = 1 / 0.062;
export const DAMPING = 0.76;
/** Looser, for the way back after a pull. */
export const RELEASE = 0.62;

export class Spring {
  value: number;
  target: number;
  velocity = 0;
  damping = DAMPING;

  constructor(value = 0) {
    this.value = this.target = value;
  }

  /** Heads for a new place and keeps the speed it has. */
  to(target: number, velocity?: number, damping = DAMPING) {
    this.target = target;
    this.damping = damping;
    if (velocity !== undefined) this.velocity = velocity;
  }

  /** Is there at once, without moving. */
  set(value: number) {
    this.value = this.target = value;
    this.velocity = 0;
  }

  get still() {
    return Math.abs(this.value - this.target) < 0.05 && Math.abs(this.velocity) < 0.5;
  }

  /** Exact solution of a damped spring, so slow frames cannot make it explode. */
  step(seconds: number) {
    if (this.still) {
      this.value = this.target;
      this.velocity = 0;
      return;
    }
    const z = this.damping;
    const off = this.value - this.target;
    const wave = SPEED * Math.sqrt(1 - z * z);
    const fade = Math.exp(-z * SPEED * seconds);
    const b = (this.velocity + z * SPEED * off) / wave;
    const cos = Math.cos(wave * seconds);
    const sin = Math.sin(wave * seconds);
    this.value = this.target + fade * (off * cos + b * sin);
    this.velocity = fade * ((b * wave - z * SPEED * off) * cos - (off * wave + z * SPEED * b) * sin);
  }
}
