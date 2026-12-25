/** What the panel on the page is set to. The scenes listen to it. */
export type Mode = 'silent' | 'balanced' | 'turbo';
export type Gpu = 'eco' | 'standard' | 'ultimate';
export type Row = 'mode' | 'gpu' | 'hz' | 'limit' | 'keys';

export const state = {
  mode: 'balanced' as Mode, gpu: 'standard' as Gpu, hz: '240', limit: '80', keys: 'mid', overdrive: true, mic: true,
};
export type State = typeof state;
export const news = new EventTarget();

export function set<K extends keyof State>(what: K, to: State[K]) {
  if (state[what] === to) return;
  state[what] = to;
  news.dispatchEvent(new CustomEvent(what));
}

/** What the sensors say in each mode. */
export const SENSORS = {
  silent: { cpu: 61, gpu: 52, fans: 1700 },
  balanced: { cpu: 54, gpu: 47, fans: 2300 },
  turbo: { cpu: 48, gpu: 43, fans: 5400 },
} as const satisfies Record<Mode, { cpu: number; gpu: number; fans: number }>;
/** What each mode adds to the wind. */
export const PUSH = { silent: -0.3, balanced: 0, turbo: 0.6 } as const satisfies Record<Mode, number>;
export const NAMES = { silent: 'Silent', balanced: 'Balanced', turbo: 'Turbo' } as const;
export const MODE_ICONS = { silent: 'moon', balanced: 'balance', turbo: 'bolt' } as const;
