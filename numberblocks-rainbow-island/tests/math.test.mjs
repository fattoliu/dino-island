import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valid, combine, split } from '../math.js';

test('valid accepts exactly the integers 1 through 10', () => {
  for (let n = -20; n <= 25; n += 1) {
    assert.equal(valid(n), n >= 1 && n <= 10);
    assert.equal(valid(n + .5), false);
  }
  for (const n of [null, undefined, NaN, Infinity, '1', '10', true, {}, [1]]) {
    assert.equal(valid(n), false);
  }
});
test('every ordered pair of friends combines exactly when the result fits', () => {
  for (let a = 1; a <= 10; a += 1) for (let b = 1; b <= 10; b += 1) {
    assert.equal(combine(a, b), a + b <= 10 ? a + b : null, `${a} + ${b}`);
  }
  for (const n of [0, -1, 11, 1.2, '1', null, undefined, NaN, Infinity]) {
    for (let b = 1; b <= 10; b += 1) {
      assert.equal(combine(n, b), null);
      assert.equal(combine(b, n), null);
    }
  }
});
test('every valid partition preserves count and round-trips through combine', () => {
  for (let n = 2; n <= 10; n += 1) {
    const [a, b] = split(n);
    assert.ok(valid(a) && valid(b));
    assert.equal(a, Math.floor(n / 2));
    assert.equal(b, Math.ceil(n / 2));
    assert.equal(combine(a, b), n);
  }
  for (const n of [0, -1, 1, 11, 1.5, '4', null, undefined, NaN, Infinity]) {
    assert.equal(split(n), null);
  }
});
