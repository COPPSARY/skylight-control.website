/** Brings the panel on the page to life. */
import { drive } from '../wind/wind';
import { Segments } from './segments';
import { Spring } from './spring';
import { NAMES, PUSH, SENSORS, news, set, state, type Gpu, type Mode, type Row, type State } from './state';

/** In the app's own words (crates/app/src/control.rs). */
const ASK = {
  eco: ['Turn off the graphics card?', 'Apps using it (games, editors, some browsers) may close or stop responding, so save your work first. Displays connected through its ports will go blank.', 'Switch to Eco'],
  ultimate: ['Switch to Ultimate?', 'The built-in screen will run directly on the graphics card after a restart. Battery life will be shorter, and Eco is unavailable until you switch back.', 'Switch'],
  standard: ['Leave Ultimate mode?', 'The graphics card returns to Standard after a restart.', 'Switch'],
} as const;

export interface Panel {
  open(on: boolean): void;
  spot(row: Row | null): void;
  press(row: Row, to: string): void;
  readonly shown: boolean;
}

const find = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

export function startPanel(stop: AbortSignal): Panel {
  const box = find('#panel');
  const tray = find('#tray');
  const sheet = find('#panel .sheet');
  const sets = new Map<Row, Segments>();
  const small = matchMedia('(max-width: 960px)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let asked: Gpu | null = null;
  let back: HTMLElement | null = null;
  let wanted = false;
  let closed = false;

  const ask = (to: Gpu) => {
    const [title, text, yes] = ASK[to];
    asked = to;
    back = document.activeElement as HTMLElement;
    find('#ask-title').textContent = title;
    find('#ask-text').textContent = text;
    find('#ask-yes').textContent = yes;
    sheet.hidden = false;
    find('#ask-no').focus({ preventScroll: true });
    news.dispatchEvent(new CustomEvent('ask', { detail: to }));
  };
  const answer = (yes: boolean) => {
    if (sheet.hidden) return;
    sheet.hidden = true;
    if (yes && asked) {
      sets.get('gpu')!.show(asked);
      set('gpu', asked);
    }
    news.dispatchEvent(new CustomEvent('answer'));
    back?.focus({ preventScroll: true });
  };
  const pick = (row: Row, to: string) => {
    if (row !== 'gpu') {
      set(row, to as never);
      return true;
    }
    if (state.gpu === 'eco' && to === 'standard') {
      set('gpu', 'standard');
      return true;
    }
    if (to === 'eco' && state.gpu === 'ultimate') {
      find('.foot').textContent = 'Switch to Standard first, then choose Eco.';
      setTimeout(() => { find('.foot').textContent = 'ROG Zephyrus M16'; }, 3200);
      return false;
    }
    ask(to as Gpu);
    return false;
  };
  for (const el of box.querySelectorAll<HTMLElement>('.prow')) {
    const row = el.dataset.row as Row;
    const seg = new Segments(el.querySelector('.seg')!, (to) => pick(row, to));
    seg.show(state[row]);
    sets.set(row, seg);
    news.addEventListener(row, () => seg.show(state[row as keyof State] as string), { signal: stop });
  }
  find('#ask-yes').addEventListener('click', () => answer(true), { signal: stop });
  find('#ask-no').addEventListener('click', () => answer(false), { signal: stop });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (sheet.hidden) shut();
    else answer(false);
  }, { signal: stop });
  const over = find<HTMLInputElement>('#overdrive');
  over.checked = state.overdrive;
  over.addEventListener('change', () => set('overdrive', over.checked), { signal: stop });

  // Readings run to their new values instead of jumping.
  const from = SENSORS[state.mode];
  const values: Record<'cpu' | 'gpu' | 'fans', number> = { ...from };
  let run = 0;
  const read = () => {
    find('#cpu').textContent = `${Math.round(values.cpu)}°`;
    find('#gpu').textContent = state.gpu === 'eco' ? 'Off' : `${Math.round(values.gpu)}°`;
    find('#rpm').textContent = String(Math.round(values.fans / 100) * 100);
  };
  const follow = () => {
    drive(PUSH[state.mode]);
    cancelAnimationFrame(run);
    const goal = SENSORS[state.mode];
    const step = () => {
      let far = 0;
      for (const k of ['cpu', 'gpu', 'fans'] as const) {
        values[k] += (goal[k] - values[k]) * (quiet.matches ? 1 : 0.045);
        far = Math.max(far, Math.abs(goal[k] - values[k]) / goal[k]);
      }
      read();
      if (far > 0.004 && !stop.aborted) run = requestAnimationFrame(step);
    };
    step();
  };
  news.addEventListener('mode', follow, { signal: stop });
  news.addEventListener('gpu', read, { signal: stop });
  const hold = () => {
    const limit = Number(state.limit);
    find('#charge').textContent = limit < 78 ? `78% · on hold` : limit === 80 ? '78% · holding' : '78% · charging';
    find('#panel .cell b').style.width = '78%';
  };
  news.addEventListener('limit', hold, { signal: stop });
  follow();
  hold();

  // Open and close: it grows out of the corner beside the clock.
  const grow = new Spring(0);
  let frame = 0;
  let last = 0;
  const draw = () => {
    const v = grow.value / 100;
    box.style.setProperty('--in', String(Math.max(0, Math.min(1, v))));
    box.style.setProperty('--zoom', String(0.82 + 0.18 * v));
    box.style.visibility = v > 0.02 ? 'visible' : 'hidden';
  };
  const tick = (ms: number) => {
    grow.step(Math.min(0.05, Math.max(0, ms - last) / 1000));
    last = ms;
    draw();
    frame = grow.still || stop.aborted ? 0 : requestAnimationFrame(tick);
  };
  const go = () => {
    const on = wanted && !closed;
    box.inert = !on;
    box.classList.toggle('open', on);
    tray.hidden = !(wanted && closed);
    grow.to(on ? 100 : 0);
    if (quiet.matches) grow.set(on ? 100 : 0);
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  const shut = () => {
    closed = true;
    go();
    tray.focus({ preventScroll: true });
  };
  find('#panel-close').addEventListener('click', shut, { signal: stop });
  tray.addEventListener('click', () => {
    closed = false;
    go();
    find('#panel-close').focus({ preventScroll: true });
  }, { signal: stop });
  const fit = () => box.style.setProperty('--fit', String(small.matches ? 1 : Math.max(0.62, Math.min(1, (innerHeight - 116) / 572))));
  addEventListener('resize', fit, { signal: stop });
  fit();
  draw();

  return {
    get shown() { return wanted && !closed; },
    open(on) {
      if (wanted === on) return;
      wanted = on;
      if (!on) answer(false);
      go();
    },
    spot(row) { box.dataset.spot = row ?? ''; },
    press(row, to) {
      if (state[row] !== to && pick(row, to)) sets.get(row)!.show(to);
    },
  };
}

/** The next fan mode, as Fn + F5 does it. */
export function next() {
  const all: Mode[] = ['balanced', 'turbo', 'silent'];
  set('mode', all[(all.indexOf(state.mode) + 1) % 3]!);
  return NAMES[state.mode];
}
