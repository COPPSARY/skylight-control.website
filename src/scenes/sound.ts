/** The sound of the fans, made from noise. Silent until someone asks for it. */
import { news, state } from '../panel/state';

const TONE = { silent: [260, 0.05], balanced: [520, 0.11], turbo: [1500, 0.26] } as const;

export function startSound(button: HTMLButtonElement, stop: AbortSignal) {
  let all: { ctx: AudioContext; low: BiquadFilterNode; loud: GainNode } | null = null;
  let on = false;
  const make = () => {
    const ctx = new AudioContext();
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let v = 0;
    // Brown noise: every step stays close to the one before.
    for (let i = 0; i < data.length; i++) data[i] = (v = (v + 0.09 * (Math.random() * 2 - 1)) / 1.02) * 2.6;
    const from = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    const low = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 300 });
    const loud = new GainNode(ctx, { gain: 0 });
    from.connect(low).connect(loud).connect(ctx.destination);
    from.start();
    return { ctx, low, loud };
  };
  const play = () => {
    if (!all) return;
    const [tone, gain] = TONE[state.mode];
    const t = all.ctx.currentTime;
    all.low.frequency.setTargetAtTime(tone, t, 0.5);
    all.loud.gain.setTargetAtTime(on && document.documentElement.dataset.part === 'modes' ? gain : 0, t, on ? 0.45 : 0.12);
  };
  button.addEventListener('click', () => {
    on = !on;
    all ??= make();
    void all.ctx.resume();
    button.textContent = on ? 'Quiet, please' : 'Hear the fans';
    button.ariaPressed = String(on);
    play();
  }, { signal: stop });
  news.addEventListener('mode', play, { signal: stop });
  news.addEventListener('part', play, { signal: stop });
  stop.addEventListener('abort', () => void all?.ctx.close());
}
