/** Opens and closes the menu at the top, and shows short messages in it. */
import { svg, type IconName } from '../components/icons';
import { Spring } from '../panel/spring';

type View = '' | 'menu' | 'tell';
export interface Message { icon: IconName; title: string; text?: string; level?: number; hue?: string }

const wide = new Spring(0);
const tall = new Spring(0);
let bar: HTMLElement;
let frame: HTMLElement;
let pill: HTMLButtonElement;
let view: View = '';
let run = 0;
let last = 0;
let over = 0;
let leave = 0;

function size(of: View): [number, number] {
  const el = bar.querySelector<HTMLElement>(of === 'menu' ? '#menu' : of === 'tell' ? '.tell' : '.pill')!;
  return [el.offsetWidth, el.offsetHeight];
}
function draw() {
  frame.style.width = `${wide.value}px`;
  frame.style.height = `${tall.value}px`;
}
function tick(ms: number) {
  const gap = Math.min(0.05, Math.max(0, ms - last) / 1000);
  last = ms;
  wide.step(gap);
  tall.step(gap);
  draw();
  run = wide.still && tall.still ? 0 : requestAnimationFrame(tick);
}
function fit(atOnce = false) {
  const [w, h] = size(view);
  wide.to(w);
  tall.to(h);
  if (atOnce || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    wide.set(w);
    tall.set(h);
  }
  if (!run) {
    last = performance.now();
    run = requestAnimationFrame(tick);
  }
}
function show(to: View) {
  if (view === to) return fit();
  view = to;
  bar.dataset.view = to;
  pill.setAttribute('aria-expanded', String(to === 'menu'));
  bar.querySelector<HTMLElement>('#menu')!.inert = to !== 'menu';
  fit();
}

/** Says something for a moment, unless the menu is in use. */
export function tell(m: Message) {
  if (view === 'menu') return;
  const box = bar.querySelector<HTMLElement>('.tell')!;
  const word = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text });
  const icon = document.createElement('i');
  icon.innerHTML = svg(m.icon, 21);
  if (m.hue) icon.style.color = m.hue;
  const all: Element[] = [icon, word('strong', m.title)];
  if (m.level !== undefined) {
    const level = document.createElement('b');
    level.style.setProperty('--level', String(m.level));
    all.push(level);
  } else if (m.text) all.push(word('span', m.text));
  box.replaceChildren(...all);
  show('tell');
  clearTimeout(over);
  over = window.setTimeout(() => { if (view === 'tell') show(''); }, 1700);
}

/** Changes what the pill says after the page changed. */
function arrive() {
  bar.querySelector('.where')!.textContent = document.body.dataset.name ?? '';
  for (const a of bar.querySelectorAll<HTMLAnchorElement>('#menu a')) {
    if (a.pathname === location.pathname) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (view === 'menu') show('');
  fit();
}

export function startBar() {
  bar = document.querySelector('#bar')!;
  frame = bar.querySelector('.frame')!;
  pill = bar.querySelector('.pill')!;
  bar.querySelector<HTMLElement>('#menu')!.inert = true;
  fit(true);
  draw();
  bar.classList.add('ready');
  pill.addEventListener('click', () => {
    show('menu');
    bar.querySelector<HTMLElement>('#menu a')!.focus({ preventScroll: true });
  });
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || view !== 'menu') return;
    show('');
    pill.focus({ preventScroll: true });
  });
  bar.addEventListener('focusout', (e) => {
    if (view === 'menu' && e.relatedTarget && !bar.contains(e.relatedTarget as Node)) show('');
  });
  document.addEventListener('pointerdown', (e) => {
    if (view === 'menu' && !bar.contains(e.target as Node)) show('');
  });
  // Only a mouse can rest on it.
  bar.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(leave);
    leave = window.setTimeout(() => show('menu'), 90);
  });
  bar.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(leave);
    leave = window.setTimeout(() => { if (view === 'menu') show(''); }, 260);
  });
  addEventListener('resize', () => fit(true));
  void document.fonts.ready.then(() => fit());
  document.addEventListener('astro:page-load', arrive);
}
