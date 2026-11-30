import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePoints, numericPoints, sumNumericPoints } from '../src/exam-scoring.mjs';

test('keeps UN as a distinct answer value', () => {
  assert.equal(normalizePoints('UN'), 'UN');
});

test('normalizes numeric answer values and invalid values', () => {
  assert.equal(normalizePoints('3'), 3);
  assert.equal(normalizePoints('invalid'), 0);
});

test('totals remain numeric when answers include UN', () => {
  assert.equal(numericPoints('UN'), 0);
  assert.equal(sumNumericPoints([0, 2, 'UN', 1]), 3);
});
