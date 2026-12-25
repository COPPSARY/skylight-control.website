import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Spring } from '../src/panel/spring.ts';

const run = (s: Spring, seconds: number, frame: number) => {
  let most = s.value;
  for (let t = 0; t < seconds; t += frame) {
    s.step(frame);
    most = Math.max(most, s.value);
  }
  return most;
};

test('it arrives, a little past the goal first, and then rests', () => {
  const s = new Spring(0);
  s.to(100);
  const most = run(s, 1.2, 1 / 60);
  assert.ok(most > 101 && most < 106, `went to ${most}`);
  assert.ok(s.still);
  assert.equal(s.value, 100);
});

test('slow frames give the same place as fast ones', () => {
  const [slow, fast] = [new Spring(0), new Spring(0)];
  slow.to(100);
  fast.to(100);
  run(slow, 0.199, 0.05);
  run(fast, 0.1995, 0.001);
  assert.ok(Math.abs(slow.value - fast.value) < 0.01, `${slow.value} and ${fast.value}`);
});

test('a new goal keeps the speed', () => {
  const s = new Spring(0);
  s.to(100);
  s.step(0.05);
  const speed = s.velocity;
  s.to(0);
  assert.equal(s.velocity, speed);
});
