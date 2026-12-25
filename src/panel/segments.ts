/** A row of choices with one glass thumb. It can be clicked, dragged and moved
 *  with the arrow keys, and springs like the one in the app. */
import { DAMPING, SPEED, Spring } from './spring';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Segments {
  private at = new Spring(0);
  private lift = new Spring(0);
  private frame = 0;
  private last = 0;
  private held: { from: number; start: number; moved: boolean } | null = null;
  private thumb: HTMLElement;
  readonly all: HTMLButtonElement[];
  now: number;

  /** `pick` says whether the choice is taken. If not, the thumb goes back. */
  constructor(private box: HTMLElement, private pick: (to: string) => boolean) {
    this.thumb = box.querySelector('.thumb')!;
    this.all = [...box.querySelectorAll('button')];
    this.now = Math.max(0, this.all.findIndex((b) => b.ariaChecked === 'true'));
    // The springs count in hundredths, as they stop at a twentieth of a unit.
    this.at.set(this.now * 100);
    this.draw();
    box.addEventListener('pointerdown', (e) => this.down(e));
    box.addEventListener('pointermove', (e) => this.drag(e));
    box.addEventListener('pointerup', (e) => this.up(e));
    box.addEventListener('pointercancel', () => this.drop());
    box.addEventListener('keydown', (e) => this.key(e));
    // From a screen reader, which presses no pointer.
    box.addEventListener('click', (e) => {
      if (e.detail === 0) this.choose(this.all.indexOf((e.target as Element).closest('button')!));
    });
  }

  private place(e: PointerEvent) {
    const r = this.box.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * this.all.length - 0.5;
  }

  private down(e: PointerEvent) {
    if (e.button) return;
    const at = this.place(e);
    if (Math.abs(at - this.now) < 0.5) {
      this.held = { from: at, start: this.now, moved: false };
      this.box.setPointerCapture(e.pointerId);
      this.lift.to(100);
      this.wake();
    } else this.held = null;
  }

  private drag(e: PointerEvent) {
    if (!this.held) return;
    const at = this.place(e);
    if (Math.abs(at - this.held.from) > 0.06) this.held.moved = true;
    if (!this.held.moved) return;
    const to = this.held.start + at - this.held.from;
    const most = this.all.length - 1;
    // Past the ends it only gives a little.
    this.at.to(100 * (to < 0 ? to * 0.18 : to > most ? most + (to - most) * 0.18 : to));
    this.wake();
  }

  private up(e: PointerEvent) {
    if (this.held?.moved) {
      const to = Math.max(0, Math.min(this.all.length - 1, Math.round(this.at.target / 100)));
      this.drop();
      this.choose(to);
    } else {
      this.drop();
      const at = Math.round(this.place(e));
      if (at >= 0 && at < this.all.length) this.choose(at);
    }
  }

  private drop() {
    this.held = null;
    this.lift.to(0);
    this.at.to(this.now * 100);
    this.wake();
  }

  private key(e: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const to = (this.now + by + this.all.length) % this.all.length;
    this.all[to]!.focus();
    this.choose(to);
  }

  private choose(to: number) {
    if (to < 0 || to === this.now || !this.pick(this.all[to]!.dataset.to!)) return this.show(this.all[this.now]!.dataset.to!);
    this.show(this.all[to]!.dataset.to!);
  }

  /** Moves the thumb, without asking. */
  show(id: string) {
    this.now = Math.max(0, this.all.findIndex((b) => b.dataset.to === id));
    this.all.forEach((b, i) => {
      b.ariaChecked = String(i === this.now);
      b.tabIndex = i === this.now ? 0 : -1;
    });
    this.at.to(this.now * 100, undefined, DAMPING);
    if (calm()) this.at.set(this.now * 100);
    this.wake();
  }

  private wake() {
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame((ms) => this.tick(ms));
    }
  }

  private tick(ms: number) {
    this.frame = 0;
    const gap = Math.min(0.05, Math.max(0, ms - this.last) / 1000);
    this.last = ms;
    this.at.step(gap);
    this.lift.step(gap);
    this.draw();
    if (!this.at.still || !this.lift.still) this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  private draw() {
    // It stretches in the direction it moves.
    const fast = Math.min(1, Math.abs(this.at.velocity) / (100 * SPEED));
    const up = this.lift.value / 100;
    this.thumb.style.transform = `translateX(${this.at.value}%) scale(${1 + 0.06 * up + 0.16 * fast}, ${1 + 0.14 * up - 0.12 * fast})`;
    this.thumb.style.setProperty('--lift', String(Math.max(0, up)));
  }
}
