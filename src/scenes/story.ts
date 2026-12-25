/** The scenes on the home page. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Panel } from '../panel/panel';
import { SENSORS, news, state } from '../panel/state';
import { light } from '../wind/wind';
import { startChart } from './chart';
import { startSound } from './sound';

gsap.registerPlugin(ScrollTrigger, SplitText);
const find = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const part = () => document.documentElement.dataset.part;

/** Both fans turn as fast as the panel says. */
function fans(stop: AbortSignal) {
  const wheels = [...document.querySelectorAll<SVGGElement>('.fans g')];
  const said = [...document.querySelectorAll('.fans b')];
  const now = { fans: SENSORS[state.mode].fans as number, turn: 0 };
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const speed = () => gsap.to(now, { fans: SENSORS[state.mode].fans, duration: quiet.matches ? 0 : 1.6, ease: 'power2.out', overwrite: true });
  const turn = (_: number, gap: number) => {
    if (part() !== 'modes') return;
    said.forEach((b, i) => {
      const own = state.gpu === 'eco' && i ? now.fans * 0.7 : now.fans * (i ? 1.04 : 1);
      const text = String(Math.round(own / 100) * 100);
      if (b.textContent !== text) b.textContent = text;
    });
    if (quiet.matches) return;
    now.turn += (gap / 1000) * now.fans * 0.13;
    wheels.forEach((g, i) => { g.style.transform = `rotate(${now.turn * (i ? -1.04 : 1)}deg)`; });
  };
  news.addEventListener('mode', speed, { signal: stop });
  gsap.ticker.add(turn);
  stop.addEventListener('abort', () => gsap.ticker.remove(turn));
}

/** Eco puts half of the lights out. */
function graphics(panel: Panel, stop: AbortSignal) {
  const chips = find('.chips');
  const button = find<HTMLButtonElement>('#eco');
  const show = () => {
    chips.dataset.gpu = state.gpu;
    button.textContent = state.gpu === 'eco' ? 'Back to Standard' : 'Switch to Eco';
    light(state.gpu === 'eco' && part() === 'graphics' ? 0.3 : 1);
  };
  button.addEventListener('click', () => panel.press('gpu', state.gpu === 'standard' ? 'eco' : 'standard'), { signal: stop });
  news.addEventListener('gpu', show, { signal: stop });
  news.addEventListener('part', show, { signal: stop });
  show();
}

/** Fills up while one scrolls, as far as the panel lets it. */
function battery(media: gsap.MatchMedia, stop: AbortSignal) {
  const tank = find('.tank');
  const level = find('#level');
  const now = { full: 20 };
  let scrolled = 0;
  const pour = () => {
    const to = Math.min(Number(state.limit), 20 + scrolled * 110);
    gsap.to(now, {
      full: to, duration: 0.7, ease: 'power3.out', overwrite: true,
      onUpdate: () => {
        tank.style.setProperty('--full', String(now.full / 100));
        level.textContent = String(Math.round(now.full));
      },
    });
  };
  media.add('(min-width: 1px)', () => {
    ScrollTrigger.create({ trigger: '#battery', start: 'top 60%', end: 'bottom 90%', onUpdate: (t) => { scrolled = t.progress; pour(); }, onRefresh: (t) => { scrolled = t.progress; pour(); } });
  });
  news.addEventListener('limit', pour, { signal: stop });
}

function keyboard(stop: AbortSignal) {
  const board = find('.board');
  const root = document.documentElement;
  const colour = (c: string) => root.style.setProperty('--key', c);
  const press = (all: NodeListOf<HTMLElement>, on: Element) => all.forEach((b) => { b.ariaPressed = String(b === on); });
  const dots = document.querySelectorAll<HTMLElement>('.dots button');
  const effects = document.querySelectorAll<HTMLElement>('.effects button');
  for (const b of dots) b.addEventListener('click', () => { colour(b.dataset.colour!); press(dots, b); }, { signal: stop });
  for (const b of effects) {
    b.addEventListener('click', () => {
      board.dataset.effect = b.dataset.effect;
      find('#effect').textContent = b.dataset.effect!;
      press(effects, b);
    }, { signal: stop });
  }
  const level = () => { board.dataset.level = state.keys; };
  news.addEventListener('keys', level, { signal: stop });
  level();
  const key = (e: KeyboardEvent) => {
    if (part() === 'keys' && e.code) board.querySelector(`[data-code="${CSS.escape(e.code)}"]`)?.classList.toggle('down', e.type === 'keydown');
  };
  addEventListener('keydown', key, { signal: stop });
  addEventListener('keyup', key, { signal: stop });
  stop.addEventListener('abort', () => root.style.removeProperty('--key'));
}

/** From what it was to what it is. */
function weight(media: gsap.MatchMedia) {
  const cells = [...document.querySelectorAll<HTMLElement>('.megs i')];
  const said = find('#megs');
  const least = Number(said.textContent);
  const show = (progress: number) => {
    const left = Math.round(cells.length - (cells.length - least) * Math.max(0, Math.min(1, (progress - 0.2) / 0.5)));
    said.textContent = String(left);
    cells.forEach((c, i) => c.classList.toggle('gone', i >= left));
  };
  media.add('(prefers-reduced-motion: no-preference)', () => {
    ScrollTrigger.create({ trigger: '#weight', start: 'top 60%', end: 'bottom bottom', onUpdate: (t) => show(t.progress), onRefresh: (t) => show(t.progress) });
  });
  media.add('(prefers-reduced-motion: reduce)', () => show(1));
}

function words(media: gsap.MatchMedia, stop: AbortSignal) {
  media.add('(prefers-reduced-motion: no-preference)', () => {
    void document.fonts.ready.then(() => {
      if (stop.aborted) return;
      for (const h of document.querySelectorAll<HTMLElement>('.stage h2, .plain h2, .last h2')) {
        // Each headline is taken apart only when it is about to be seen.
        ScrollTrigger.create({
          trigger: h.closest('section'), start: 'top 130%', once: true,
          onEnter: () => {
            const storm = h.closest('#modes');
            const { words, chars } = SplitText.create(h, storm ? { type: 'words,chars', charsClass: 'char', wordsClass: 'word' } : { type: 'words', wordsClass: 'word' });
            chars.forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i)));
            // They come in with the wind, from the left.
            gsap.from(words, {
              xPercent: -36, opacity: 0, skewX: 16, filter: 'blur(12px)', duration: 1, stagger: 0.09, ease: 'power4.out',
              scrollTrigger: { trigger: h.closest('section'), start: 'top 42%' },
            });
          },
        });
      }
    });
    gsap.to('.hero .name', { xPercent: 7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('.fans figure', { scale: 0.6, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'back.out(1.5)', scrollTrigger: { trigger: '#modes', start: 'top 45%' } });
    gsap.from('.board > div', { x: -90, opacity: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '#keys', start: 'top 45%' } });
  });
}

export function startStory(panel: Panel, stop: AbortSignal) {
  // How tall each scene is, for the phones it does not fit on.
  const sizes = new ResizeObserver((all) => {
    for (const { target } of all) (target as HTMLElement).style.setProperty('--high', `${(target as HTMLElement).offsetHeight}px`);
    news.dispatchEvent(new CustomEvent('fit'));
  });
  for (const el of document.querySelectorAll('.stage')) sizes.observe(el);
  stop.addEventListener('abort', () => sizes.disconnect());
  const media = gsap.matchMedia();
  // One thing after the other, so the page can answer in between.
  const rest = [
    () => fans(stop),
    () => startSound(find<HTMLButtonElement>('#hear'), stop),
    () => startChart(find<SVGSVGElement>('.chart'), stop),
    () => graphics(panel, stop),
    () => keyboard(stop),
    () => { battery(media, stop); weight(media); },
    () => words(media, stop),
  ];
  const step = () => {
    if (stop.aborted) return;
    rest.shift()?.();
    if (rest.length) setTimeout(step);
  };
  setTimeout(step);
  document.addEventListener('astro:before-swap', () => {
    media.revert();
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }, { once: true });
}
