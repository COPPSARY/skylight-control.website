/** The fan curve, with the rules of the app: eight points, never below what the
 *  firmware wants, and never less wind when it gets hotter. */
export const HEAT = [30, 40, 50, 60, 70, 80, 90, 100] as const;
/** Least the firmware of the tested laptop takes, in percent. */
export const LEAST = [0, 0, 0, 0, 16, 31, 31, 31] as const;

export type Curve = number[];
export const SILENT: Curve = [0, 0, 4, 10, 20, 34, 42, 48];
export const BALANCED: Curve = [10, 13, 15, 18, 31, 54, 54, 54];
export const TURBO: Curve = [28, 32, 38, 48, 62, 78, 92, 100];

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** Moves one point. Its neighbours give way, so the line never falls. */
export function move(curve: Curve, point: number, to: number): Curve {
  const next = curve.map((v, i) => (i === point ? clamp(Math.round(to), LEAST[i]!, 100) : v));
  for (let i = point + 1; i < next.length; i++) next[i] = Math.max(next[i]!, next[i - 1]!);
  for (let i = point - 1; i >= 0; i--) next[i] = Math.max(LEAST[i]!, Math.min(next[i]!, next[i + 1]!));
  return next;
}

/** Percent at a temperature, on the straight line between two points. */
export function at(curve: Curve, heat: number) {
  const x = clamp((heat - HEAT[0]) / 10, 0, HEAT.length - 1);
  const i = Math.min(HEAT.length - 2, Math.floor(x));
  return curve[i]! + (curve[i + 1]! - curve[i]!) * (x - i);
}
