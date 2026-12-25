/** The fan curve one can draw. The wind of the page follows it. */
import { BALANCED, HEAT, LEAST, at, move, type Curve } from '../panel/curve';
import { news } from '../panel/state';
import { shape } from '../wind/wind';

const SVG = 'http://www.w3.org/2000/svg';
const make = <K extends keyof SVGElementTagNameMap>(tag: K, set: Record<string, string | number>, into: Element) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(set)) el.setAttribute(k, String(v));
  into.append(el);
  return el;
};

export function startChart(svg: SVGSVGElement, stop: AbortSignal) {
  const heat = document.querySelector<HTMLInputElement>('#heat')!;
  const said = [document.querySelector('#heat-now')!, document.querySelector('#heat-fan')!] as const;
  let curve: Curve = [...BALANCED];
  let [w, h] = [800, 300];
  const pad = { left: 52, right: 26, top: 22, bottom: 34 };
  const x = (i: number) => pad.left + ((w - pad.left - pad.right) * i) / (HEAT.length - 1);
  const y = (v: number) => pad.top + (h - pad.top - pad.bottom) * (1 - v / 100);
  const line = (all: readonly number[]) => all.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');

  const grid = make('g', { class: 'grid' }, svg);
  const least = make('path', { class: 'least' }, svg);
  const now = make('path', { class: 'now' }, svg);
  const path = make('path', { class: 'line' }, svg);
  const points = HEAT.map((t, i) => make('circle', {
    r: 11, tabindex: 0, role: 'slider', 'aria-label': `Fan speed at ${t}°`, 'aria-valuemin': LEAST[i]!, 'aria-valuemax': 100, 'aria-orientation': 'vertical',
  }, svg));

  const draw = () => {
    path.setAttribute('d', line(curve));
    points.forEach((p, i) => {
      p.setAttribute('cx', String(x(i)));
      p.setAttribute('cy', String(y(curve[i]!)));
      p.setAttribute('aria-valuenow', String(curve[i]));
      p.setAttribute('aria-valuetext', `${curve[i]}%`);
    });
    const t = Number(heat.value);
    const here = x((t - HEAT[0]) / 10);
    now.setAttribute('d', `M${here} ${y(100)} L${here} ${y(0)}`);
    said[0].textContent = `${t}°`;
    said[1].textContent = `${Math.round(at(curve, t))}%`;
  };
  const lay = () => {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    [w, h] = [r.width, r.height];
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    grid.replaceChildren();
    for (const v of [0, 25, 50, 75, 100]) {
      make('path', { d: `M${pad.left} ${y(v)} L${w - pad.right} ${y(v)}` }, grid);
      make('text', { x: pad.left - 12, y: y(v) + 5, 'text-anchor': 'end' }, grid).textContent = `${v}%`;
    }
    HEAT.forEach((t, i) => { if (w > 560 || i % 2 === 0 || i === 7) make('text', { x: x(i), y: h - 6, 'text-anchor': 'middle' }, grid).textContent = `${t}°`; });
    least.setAttribute('d', `${line(LEAST)} L${x(7)} ${y(0)} L${x(0)} ${y(0)} Z`);
    draw();
  };
  const change = (to: Curve) => {
    curve = to;
    shape(curve);
    draw();
  };

  let held = -1;
  svg.addEventListener('pointerdown', (e) => {
    const r = svg.getBoundingClientRect();
    const [px, py] = [e.clientX - r.left, e.clientY - r.top];
    // A finger needs more room than a mouse.
    const reach = e.pointerType === 'mouse' ? 24 : 34;
    held = points.findIndex((_, i) => Math.hypot(px - x(i), py - y(curve[i]!)) < reach);
    if (held < 0) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    points[held]!.focus({ preventScroll: true });
    svg.classList.add('held');
  }, { signal: stop });
  svg.addEventListener('pointermove', (e) => {
    if (held < 0) return;
    const to = 100 * (1 - (e.clientY - svg.getBoundingClientRect().top - pad.top) / (h - pad.top - pad.bottom));
    change(move(curve, held, to));
  }, { signal: stop });
  const drop = () => { held = -1; svg.classList.remove('held'); };
  svg.addEventListener('pointerup', drop, { signal: stop });
  svg.addEventListener('pointercancel', drop, { signal: stop });
  // Or the page would scroll with the point.
  svg.addEventListener('touchmove', (e) => { if (held >= 0) e.preventDefault(); }, { passive: false, signal: stop });
  svg.addEventListener('keydown', (e) => {
    const i = points.indexOf(e.target as SVGCircleElement);
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (i < 0 || !by) return;
    e.preventDefault();
    change(move(curve, i, curve[i]! + by));
  }, { signal: stop });
  heat.addEventListener('input', draw, { signal: stop });
  const size = new ResizeObserver(lay);
  size.observe(svg);
  stop.addEventListener('abort', () => size.disconnect());
  // The air only takes the shape while the curve is on screen.
  const part = () => shape(document.documentElement.dataset.part === 'curve' ? curve : null);
  news.addEventListener('part', part, { signal: stop });
  part();
  lay();
}
