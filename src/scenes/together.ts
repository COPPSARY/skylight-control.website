/** A message of a key press: in the island of Skylight, or as the app's own pill. */
import { svg, type IconName } from '../components/icons';
import { Spring } from '../panel/spring';

const MODES = [['balance', 'Balanced'], ['bolt', 'Turbo'], ['moon', 'Silent']] as const;
type Message = { icon: IconName; title: string; text?: string; level?: boolean; hue?: string };

export function startTogether(box: HTMLElement) {
  const island = box.querySelector<HTMLElement>('.island')!;
  const own = box.querySelector<HTMLElement>('.ownpill')!;
  const says = box.querySelector<HTMLElement>('[role=status]')!;
  const card = box.querySelector<HTMLElement>('.ctlcard')!;
  const both = box.querySelector<HTMLInputElement>('.both input')!;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 0;
  const FANS = ['Fans 2300 rpm and 2400 rpm', 'Fans 5400 rpm and 5600 rpm', 'Fans 1700 rpm and 1800 rpm'] as const;
  const HEAT = ['CPU 54°  GPU 47°', 'CPU 48°  GPU 43°', 'CPU 61°  GPU 52°'] as const;
  /** What the card says about the mode. */
  const fill = () => {
    card.querySelector('.now')!.textContent = MODES[mode]![1];
    card.querySelector('.fan')!.textContent = FANS[mode]!;
    card.querySelector('.heat')!.textContent = HEAT[mode]!;
    for (const b of card.querySelectorAll<HTMLElement>('[data-mode]')) b.ariaPressed = String(Number(b.dataset.mode) === mode);
  };
  let mic = true;
  let timer = 0;

  /** One pill with its own springs. */
  const make = (el: HTMLElement, rest: [number, number] | null) => {
    const wide = new Spring(rest?.[0] ?? 120);
    const tall = new Spring(rest?.[1] ?? 34);
    // In hundredths, for the same reason as in the panel.
    const seen = new Spring(rest ? 100 : 0);
    let frame = 0;
    let last = 0;
    const draw = () => {
      el.style.width = `${wide.value}px`;
      el.style.height = `${tall.value}px`;
      if (!rest) {
        const v = seen.value / 100;
        el.style.opacity = String(Math.max(0, Math.min(1, v)));
        el.style.top = `${14 - 22 * (1 - v)}px`;
        el.style.scale = String(0.85 + 0.15 * v);
      }
    };
    const tick = (ms: number) => {
      const gap = Math.min(0.05, Math.max(0, ms - last) / 1000);
      last = ms;
      for (const s of [wide, tall, seen]) quiet.matches ? s.set(s.target) : s.step(gap);
      draw();
      frame = wide.still && tall.still && seen.still ? 0 : requestAnimationFrame(tick);
    };
    const go = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const hold = rest ? el.querySelector<HTMLElement>('.alert')! : el;
    return {
      show(m: Message) {
        const line = document.createElement('div');
        line.className = 'message';
        const icon = document.createElement('i');
        icon.innerHTML = svg(m.icon, 20);
        if (m.hue) icon.style.color = m.hue;
        line.append(icon, Object.assign(document.createElement('strong'), { textContent: m.title }));
        if (m.level) line.append(document.createElement('b'));
        else if (m.text) line.append(Object.assign(document.createElement('span'), { textContent: m.text }));
        el.classList.remove('card');
        hold.replaceChildren(line);
        el.classList.add('busy');
        if (!rest && seen.target === 0) wide.set(line.offsetWidth);
        wide.to(line.offsetWidth);
        tall.to(46);
        seen.to(100);
        if (!quiet.matches) line.animate([{ opacity: 0, filter: 'blur(8px)', scale: '.85' }, { opacity: 1, filter: 'none', scale: '1' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1)' });
        go();
      },
      /** Opens for the card. */
      open(w: number, h: number) {
        hold.replaceChildren();
        el.classList.add('busy', 'card');
        wide.to(w);
        tall.to(h);
        go();
      },
      hide() {
        el.classList.remove('busy', 'card');
        if (rest) {
          hold.replaceChildren();
          wide.to(rest[0]);
          tall.to(rest[1]);
        } else seen.to(0);
        go();
      },
    };
  };
  const theirs = make(island, [128, 34]);
  const alone = make(own, null);

  const messages: Record<string, () => Message> = {
    mode: () => {
      mode = (mode + 1) % MODES.length;
      return { icon: MODES[mode]![0], title: MODES[mode]![1], text: 'Mode' };
    },
    mic: () => {
      mic = !mic;
      return mic ? { icon: 'mic', title: 'Unmuted', text: 'Microphone', hue: '#30d158' } : { icon: 'mic_off', title: 'Muted', text: 'Microphone', hue: '#ff6961' };
    },
    // Together it is one message: the charge from Skylight, and what Control did about it.
    plug: () => (both.checked
      ? { icon: 'bolt', title: 'Charging', text: 'Balanced · 240 Hz · 64%', hue: '#30d158' }
      : { icon: 'plug', title: 'Plugged in', text: 'Balanced · 240 Hz', hue: '#30d158' }),
    light: () => ({ icon: 'sun', title: both.checked ? 'Brightness' : '70%', level: true }),
  };
  const shut = () => { theirs.hide(); alone.hide(); card.inert = true; };
  const swipe = () => {
    clearTimeout(timer);
    if (!both.checked) {
      // Only Skylight has cards.
      both.checked = true;
      box.dataset.with = 'yes';
    }
    alone.hide();
    fill();
    card.inert = false;
    theirs.open(card.offsetWidth, card.offsetHeight);
    says.textContent = `The card of Skylight Control, ${MODES[mode]![1]}`;
  };
  const press = (id: string) => {
    if (id === 'card') return island.classList.contains('card') ? shut() : swipe();
    card.inert = true;
    const m = messages[id]!();
    clearTimeout(timer);
    (both.checked ? alone : theirs).hide();
    (both.checked ? theirs : alone).show(m);
    says.textContent = `${m.title}${m.text ? `, ${m.text}` : ''}, ${both.checked ? 'in the island' : 'as its own pill'}`;
    timer = window.setTimeout(shut, 2400);
  };
  box.addEventListener('click', (e) => {
    const id = (e.target as Element).closest<HTMLElement>('[data-press]')?.dataset.press;
    if (id) press(id);
    const to = (e.target as Element).closest<HTMLElement>('[data-mode]')?.dataset.mode;
    if (!to) return;
    mode = Number(to);
    fill();
    says.textContent = `${MODES[mode]![1]}, Mode`;
  });
  both.addEventListener('change', () => {
    box.dataset.with = both.checked ? 'yes' : 'no';
    shut();
    window.setTimeout(() => press('mode'), 380);
  });
  // Once by itself, when it is first seen.
  const seen = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting) return;
    seen.disconnect();
    window.setTimeout(() => press('mode'), 500);
  }, { threshold: 0.6 });
  seen.observe(box);
  document.addEventListener('astro:before-swap', () => { seen.disconnect(); clearTimeout(timer); }, { once: true });
}
