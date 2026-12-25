/** The home page: wind and panel follow the scroll at once. The scenes come after
 *  the page has loaded, as they need the larger scripts. */
import { tell } from '../bar/bar';
import { next, startPanel, type Panel } from '../panel/panel';
import { MODE_ICONS, NAMES, news, set, state, type Row } from '../panel/state';
import { blow, drive, light, shape } from '../wind/wind';

/** Day and wind stay the same inside a part and change quickly between two. */
function follow(panel: Panel, stop: AbortSignal) {
  const parts = [...document.querySelectorAll<HTMLElement>('main > [data-day]')];
  let on: HTMLElement | null = null;
  const phone = matchMedia('(max-width: 960px)');
  let shows = false;
  /** On a phone the panel lies below the words, so it waits until they stand above it. */
  const fits = (part: HTMLElement) => {
    const stage = part.querySelector('.stage');
    if (!phone.matches || !stage) return true;
    return stage.getBoundingClientRect().bottom <= innerHeight + 4 && part.getBoundingClientRect().bottom >= innerHeight * (innerHeight > 600 ? 0.86 : 0.8);
  };
  const move = () => {
    const middle = innerHeight / 2;
    let day = Number(parts[0]!.dataset.day);
    let wind = Number(parts[0]!.dataset.wind);
    let now = parts[0]!;
    for (const part of parts.slice(1)) {
      const edge = part.getBoundingClientRect().top;
      const s = Math.max(0, Math.min(1, (middle - edge) / (innerHeight * 0.5) + 0.5));
      const soft = s * s * (3 - 2 * s);
      day += (Number(part.dataset.day) - day) * soft;
      wind += (Number(part.dataset.wind) - wind) * soft;
      if (edge < innerHeight * 0.55) now = part;
    }
    blow(day, wind);
    const may = now.dataset.panel !== undefined && fits(now);
    if (may !== shows || now !== on) panel.open(may);
    shows = may;
    if (now === on) return;
    on = now;
    document.documentElement.dataset.part = now.id;
    panel.spot((now.dataset.panel || null) as Row | null);
    news.dispatchEvent(new CustomEvent('part', { detail: now.id }));
  };
  addEventListener('scroll', move, { passive: true, signal: stop });
  addEventListener('resize', move, { signal: stop });
  // The scenes were measured, so they may stand somewhere else now.
  news.addEventListener('fit', () => requestAnimationFrame(move), { signal: stop });
  move();
}

/** The keys of the laptop, on 3, 4 and 5. */
function keys(panel: Panel, stop: AbortSignal) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target as Element).closest('input:not([type=checkbox], [type=range]), textarea, select')) return;
    if (e.key === '3') {
      set('mic', !state.mic);
      tell(state.mic ? { icon: 'mic', title: 'Unmuted', text: 'Microphone', hue: '#30d158' } : { icon: 'mic_off', title: 'Muted', text: 'Microphone', hue: '#ff6961' });
    } else if (e.key === '4') {
      document.querySelector<HTMLElement>(panel.shown ? '#panel-close' : '#tray:not([hidden])')?.click();
      (document.activeElement as HTMLElement | null)?.blur();
    } else if (e.key === '5') {
      next();
      tell({ icon: MODE_ICONS[state.mode], title: NAMES[state.mode], text: 'Mode' });
    }
  }, { signal: stop });
}

document.addEventListener('astro:page-load', () => {
  if (!document.querySelector('.hero')) return;
  const ends = new AbortController();
  document.addEventListener('astro:before-swap', () => {
    ends.abort();
    drive(0);
    shape(null);
    light(1);
    delete document.documentElement.dataset.part;
    delete document.documentElement.dataset.mode;
  }, { once: true });
  const panel = startPanel(ends.signal);
  follow(panel, ends.signal);
  keys(panel, ends.signal);
  const mode = () => { document.documentElement.dataset.mode = state.mode; };
  news.addEventListener('mode', mode, { signal: ends.signal });
  mode();
  let begun = false;
  const begin = async () => {
    if (begun) return;
    begun = true;
    const { startStory } = await import('./story');
    if (!ends.signal.aborted) startStory(panel, ends.signal);
  };
  // Someone who scrolls right away does not have to wait.
  addEventListener('scroll', begin, { once: true, passive: true, signal: ends.signal });
  if ('requestIdleCallback' in window) requestIdleCallback(() => void begin(), { timeout: 1500 });
  else setTimeout(begin, 400);
});
