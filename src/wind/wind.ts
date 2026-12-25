/** The air behind every page. It flows as strongly as the page, the fan mode and
 *  the fan curve want, and gives way to the pointer. */

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
const FRAGMENT = `
precision highp float;
uniform vec2 size, hand;
uniform vec3 top, low, glint;
uniform float t, force, bent, dim, curve[8];

float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  float n = i.x + i.y * 57.;
  return mix(mix(hash(n), hash(n + 1.), f.x), mix(hash(n + 57.), hash(n + 58.), f.x), f.y);
}
// The fan curve from the left edge to the right one.
float line(float x) {
  float at = clamp(x, 0., .9999) * 7., v = 0.;
  for (int i = 0; i < 7; i++) {
    float f = float(i);
    if (at >= f && at < f + 1.) { float s = at - f; s = s * s * (3. - 2. * s); v = mix(curve[i], curve[i + 1], s); }
  }
  return v;
}
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float wide = size.x / size.y;
  vec2 p = vec2(uv.x * wide, uv.y);
  float slow = noise(p * 1.1 + vec2(-t * .05, t * .02));
  vec3 c = mix(low, top, smoothstep(-.1, 1.15, uv.y + .3 * (slow - .5)));

  float swell = .035 + .1 * force;
  float y = p.y - bent * (line(uv.x) - .5) * .62;
  y += swell * sin(p.x * 1.55 - t * .42 + 2.6 * slow);
  y += swell * .42 * sin(p.x * 3.7 - t * .93 + y * 4.);
  // The pointer parts the air like a hand held in it.
  vec2 d = p - vec2(hand.x * wide, hand.y);
  y += .16 * d.y * exp(-dot(d, d) * 16.) / (.06 + abs(d.y));

  float light = 0.;
  for (int i = 0; i < 3; i++) {
    float layer = float(i), rows = 17. + layer * 15.;
    float at = y * rows + layer * .37, row = floor(at), f = abs(fract(at) - .5);
    float own = hash(row + layer * 113.);
    float along = p.x * (1.15 - layer * .2) - t * (.5 + own * .9) * (1. - layer * .22) + own * 31.;
    float piece = noise(vec2(along * 1.25, row * 3.7 + layer * 19.));
    float cut = .66 - .24 * force;
    float body = smoothstep(cut, cut + .3, piece);
    float pen = (.05 + .09 * force * own) * (1. + layer * .3), soft = rows / size.y * 1.6;
    light += body * smoothstep(pen + soft, pen - soft * .2, f) * (.62 - layer * .17) * (.45 + .55 * own);
  }
  c += (glint - c) * light * (.2 + .34 * force) * dim;
  // Enough grain to hide the steps of a slow gradient.
  c += (hash(dot(gl_FragCoord.xy, vec2(.0713, .1137))) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}`;

export type Rgb = [number, number, number];
interface Air { top: Rgb; low: Rgb; glint: Rgb }
/** From deep water at night to an open window by day. */
const AIRS: [number, Air][] = [
  [0, { top: [2, 20, 24], low: [3, 44, 47], glint: [118, 236, 216] }],
  [0.5, { top: [2, 38, 43], low: [5, 78, 78], glint: [150, 246, 228] }],
  [1, { top: [92, 226, 206], low: [205, 252, 242], glint: [255, 255, 255] }],
];
const mix = (a: Rgb, b: Rgb, s: number) => a.map((v, i) => v + (b[i]! - v) * s) as Rgb;
export function air(day: number): Air {
  const d = Math.max(0, Math.min(1, day));
  const i = d <= 0.5 ? 0 : 1;
  const [[from, a], [to, b]] = [AIRS[i]!, AIRS[i + 1]!];
  const s = (d - from) / (to - from);
  return { top: mix(a.top, b.top, s), low: mix(a.low, b.low, s), glint: mix(a.glint, b.glint, s) };
}
export const css = (c: Rgb) => `rgb(${c.map(Math.round).join(' ')})`;
export const gradient = (a: Air) => `linear-gradient(${css(a.top)}, ${css(a.low)})`;
/** White words, or dark ones by day. */
export const ink = (day: number) => (day > 0.74 ? 'dark' : 'light');

const UNIFORMS = ['size', 'hand', 'top', 'low', 'glint', 't', 'force', 'bent', 'dim', 'curve'] as const;
let still: MediaQueryList;
let paint: (() => void) | null = null;
let frame = 0;
let last = 0;
let drawn = 0;
let scale = 1;
let slow = 0;
let calm = false;
let shown = '';
/** What is, and where it is going. */
const now = { day: 0, force: 0.3, bent: 0, dim: 1, t: 20, x: -1, y: 0.5, curve: new Float32Array(8) };
const goal = { day: 0, force: 0.3, bent: 0, dim: 1, x: -1, y: 0.5, curve: new Float32Array(8) };
/** The fan mode adds to what the page asks for. */
let push = 0;

async function setup(canvas: HTMLCanvasElement) {
  const wish: WebGLContextAttributes = { alpha: false, antialias: false, powerPreference: 'low-power' };
  let gl = canvas.getContext('webgl', { ...wish, failIfMajorPerformanceCaveat: true });
  if (!gl) {
    // The processor would have to draw it. Then it only does so when something changes.
    gl = canvas.getContext('webgl', wish);
    calm = true;
    scale = 0.6;
  }
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  // Asking for the result too early would stop the page until it is there.
  const later = gl.getExtension('KHR_parallel_shader_compile');
  while (later && !gl.isContextLost() && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) {
    await new Promise((done) => setTimeout(done, 40));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)]));
  return () => {
    // A large screen does not need every one of its pixels for this.
    const most = Math.min(1, Math.sqrt(1.7e6 / (innerWidth * innerHeight)));
    const [w, h] = [Math.ceil(innerWidth * most * scale), Math.ceil(innerHeight * most * scale)];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const a = air(now.day);
    gl.uniform2f(u.size!, w, h);
    gl.uniform2f(u.hand!, now.x, now.y);
    for (const n of ['top', 'low', 'glint'] as const) gl.uniform3f(u[n]!, a[n][0] / 255, a[n][1] / 255, a[n][2] / 255);
    for (const n of ['t', 'force', 'bent', 'dim'] as const) gl.uniform1f(u[n]!, now[n]);
    gl.uniform1fv(u.curve!, now.curve);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** Puts the text colour in step with the air. */
function dress() {
  const root = document.documentElement;
  const tone = ink(now.day);
  if (root.dataset.ink !== tone) root.dataset.ink = tone;
  const a = air(now.day);
  const top = css(a.top);
  if (top === shown) return;
  shown = top;
  root.style.background = css(a.low);
  document.querySelector<HTMLElement>('#wind')!.style.background = gradient(a);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', top);
}

const strength = () => Math.max(0, Math.min(1, goal.force + push));

function tick(ms: number) {
  frame = 0;
  const gap = Math.min(0.1, (ms - last) / 1000 || 0.016);
  last = ms;
  const quiet = still.matches;
  const near = (rate: number) => (quiet ? 1 : 1 - Math.exp(-gap * rate));
  now.day += (goal.day - now.day) * near(6);
  now.force += (strength() - now.force) * near(2.6);
  now.bent += (goal.bent - now.bent) * near(5);
  now.dim += (goal.dim - now.dim) * near(4);
  for (let i = 0; i < 8; i++) now.curve[i]! += (goal.curve[i]! - now.curve[i]!) * near(9);
  if (now.x < 0) [now.x, now.y] = [goal.x, goal.y];
  now.x += (goal.x - now.x) * near(5);
  now.y += (goal.y - now.y) * near(5);
  const moving = Math.abs(goal.day - now.day) + Math.abs(strength() - now.force) + Math.abs(goal.bent - now.bent) + Math.abs(goal.dim - now.dim) > 0.002
    || now.curve.some((v, i) => Math.abs(v - goal.curve[i]!) > 0.002);
  // Its own clock, so a change of speed never makes the air jump.
  if (!quiet) now.t += gap * (0.18 + 2.5 * now.force * now.force);
  if (drawn && ms - drawn < 400) slow = ms - drawn > 45 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 14) {
    slow = 0;
    if (scale > 0.4) scale *= 0.75;
    else calm = true;
  }
  drawn = ms;
  dress();
  paint?.();
  if (moving || (paint && !quiet && !calm)) wake();
}

function wake() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
}

/** What this part of a page wants. Both go from 0 to 1. */
export function blow(day: number, force: number, atOnce = false) {
  goal.day = day;
  goal.force = force;
  if (atOnce) [now.day, now.force] = [day, strength()];
  wake();
}

/** Silent takes some away, Turbo adds to it. */
export function drive(by: number) {
  push = by;
  wake();
}

/** Makes the air follow a fan curve, in percent, or lets go of it. */
export function shape(curve: readonly number[] | null) {
  goal.bent = curve ? 1 : 0;
  curve?.forEach((v, i) => { goal.curve[i] = v / 100; });
  wake();
}

/** Turns the lights of the page down. 1 is all of them. */
export function light(all: number) {
  goal.dim = all;
  wake();
}

export const force = () => now.force;

export function startWind(day: number, strong: number) {
  still = matchMedia('(prefers-reduced-motion: reduce)');
  blow(day, strong, true);
  const canvas = document.querySelector<HTMLCanvasElement>('#wind canvas')!;
  // The gradient is there at once. The rest waits until the page has settled.
  const begin = async () => {
    paint = await setup(canvas);
    drawn = 0;
    if (paint) canvas.classList.add('on');
    wake();
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(() => void begin(), { timeout: 1500 }) : setTimeout(begin, 300));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    paint = null;
    canvas.classList.remove('on');
  });
  canvas.addEventListener('webglcontextrestored', begin);
  addEventListener('resize', () => { drawn = 0; wake(); });
  document.addEventListener('visibilitychange', () => { drawn = 0; wake(); });
  still.addEventListener('change', wake);
  // Changing pages replaces what was set on the root element.
  document.addEventListener('astro:after-swap', () => { shown = ''; dress(); });
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      goal.x = e.clientX / innerWidth;
      goal.y = 1 - e.clientY / innerHeight;
    }, { passive: true });
  }
}
