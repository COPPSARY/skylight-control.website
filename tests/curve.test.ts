import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCED, HEAT, LEAST, SILENT, TURBO, at, move } from '../src/panel/curve.ts';

/** What the app asks of every curve. */
const good = (c: number[]) => {
  assert.equal(c.length, HEAT.length);
  c.forEach((v, i) => {
    assert.ok(Number.isInteger(v) && v >= LEAST[i]! && v <= 100, `point ${i} is ${v}`);
    if (i) assert.ok(v >= c[i - 1]!, `falls at point ${i}`);
  });
};

test('the curves of the three modes are allowed', () => {
  for (const c of [SILENT, BALANCED, TURBO]) good(c);
});

test('no move breaks a rule, wherever a point is dragged', () => {
  for (const from of [SILENT, BALANCED, TURBO]) {
    for (let i = 0; i < HEAT.length; i++) for (const to of [-50, 0, 12.4, 30, 55, 100, 400]) good(move(from, i, to));
  }
});

test('the dragged point goes where it is put, and the curve it came from stays', () => {
  const before = [...BALANCED];
  assert.equal(move(BALANCED, 3, 70)[3], 70);
  assert.deepEqual(move(BALANCED, 3, 70).slice(4), [70, 70, 70, 70]);
  assert.equal(move(BALANCED, 7, 0)[7], 31, 'never below what the firmware wants');
  assert.deepEqual(BALANCED, before);
});

test('between two points it follows the line', () => {
  assert.equal(at(BALANCED, 30), 10);
  assert.equal(at(BALANCED, 65), 24.5);
  assert.equal(at(BALANCED, 100), 54);
  assert.equal(at(BALANCED, 10), 10);
  assert.equal(at(BALANCED, 130), 54);
});
